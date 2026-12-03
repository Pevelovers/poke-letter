package com.pokeletter.publicletter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

/** V4 마이그레이션의 제약이 정책대로 동작하는지 (#102). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Transactional
class PublicLetterSchemaTests {

	@Autowired
	UserRepository userRepository;

	@Autowired
	BallRepository ballRepository;

	@Autowired
	PublicLetterRepository letterRepository;

	@Autowired
	PublicLetterReportRepository reportRepository;

	@Autowired
	ReplyOpeningRepository openingRepository;

	@Autowired
	ReplyTextRepository replyTextRepository;

	@Autowired
	EntityManager entityManager;

	private User author;

	private Ball pokeBall;

	@BeforeEach
	void 작성자와_볼을_만든다() {
		author = userRepository.saveAndFlush(new User(Provider.KAKAO, "author"));
		pokeBall = ballRepository.saveAndFlush(new Ball(4, "poke-ball", "몬스터볼", "https://img/poke-ball.png", 1));
	}

	@Test
	void 공통_답장_문구_한_줄이_들어_있다() {
		assertThat(replyTextRepository.findAll()).singleElement().satisfies(text -> {
			assertThat(text.getDexNo()).isNull();
			assertThat(text.getText()).contains("{nickname}", "{pokemon}", "새해 복 많이");
			assertThat(text.getUpdatedAt()).isNotNull();
		});
	}

	@Test
	void 포켓몬마다_고유_답장은_하나다() {
		insertReplyText(25, "피카!");

		assertThatThrownBy(() -> insertReplyText(25, "피카피카!")).isInstanceOf(RuntimeException.class);
	}

	@Test
	void 탈퇴_신청_시각은_처음에_비어_있다() {
		entityManager.clear();

		assertThat(userRepository.findById(author.getId())).get().extracting(User::getWithdrawnAt).isNull();
	}

	@Test
	void 같은_작성자는_같은_요청_번호로_두_번_저장할_수_없다() {
		String requestId = UUID.randomUUID().toString();
		letterRepository.saveAndFlush(new PublicLetter(author, 25, "피카츄 안녕", pokeBall, requestId));

		assertThatThrownBy(() -> letterRepository
			.saveAndFlush(new PublicLetter(author, 133, "이브이 안녕", pokeBall, requestId)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 다른_작성자는_같은_요청_번호를_쓸_수_있다() {
		User other = userRepository.saveAndFlush(new User(Provider.GOOGLE, "other"));
		String requestId = UUID.randomUUID().toString();

		letterRepository.saveAndFlush(new PublicLetter(author, 25, "안녕", pokeBall, requestId));
		letterRepository.saveAndFlush(new PublicLetter(other, 25, "안녕", pokeBall, requestId));

		assertThat(letterRepository.count()).isEqualTo(2);
	}

	@Test
	void 편지는_처음에_숨겨지지_않고_확인_시각이_없다() {
		PublicLetter letter = letterRepository
			.saveAndFlush(new PublicLetter(author, 25, "안녕", pokeBall, UUID.randomUUID().toString()));
		entityManager.clear();

		assertThat(letterRepository.findById(letter.getId())).get().satisfies(saved -> {
			assertThat(saved.isHidden()).isFalse();
			assertThat(saved.getReviewedAt()).isNull();
			assertThat(saved.getCreatedAt()).isNotNull();
		});
	}

	@Test
	void 같은_사람의_같은_편지_신고는_한_건이다() {
		PublicLetter letter = letterRepository
			.saveAndFlush(new PublicLetter(author, 25, "안녕", pokeBall, UUID.randomUUID().toString()));
		User reporter = userRepository.saveAndFlush(new User(Provider.KAKAO, "reporter"));
		entityManager.persist(new PublicLetterReport(letter.getId(), reporter.getId()));
		entityManager.flush();
		entityManager.clear();

		assertThatThrownBy(() -> {
			entityManager.persist(new PublicLetterReport(letter.getId(), reporter.getId()));
			entityManager.flush();
		}).isInstanceOf(RuntimeException.class);
	}

	@Test
	void 답장을_연_기록은_포켓몬마다_한_번이다() {
		entityManager.persist(new ReplyOpening(author.getId(), 25));
		entityManager.flush();
		entityManager.clear();

		assertThatThrownBy(() -> {
			entityManager.persist(new ReplyOpening(author.getId(), 25));
			entityManager.flush();
		}).isInstanceOf(RuntimeException.class);
	}

	@Test
	void 계정을_지우면_공용_편지_답장_기록_신고가_함께_지워진다() {
		User reporter = userRepository.saveAndFlush(new User(Provider.KAKAO, "reporter"));
		PublicLetter authorsLetter = letterRepository
			.saveAndFlush(new PublicLetter(author, 25, "안녕", pokeBall, UUID.randomUUID().toString()));
		PublicLetter reportersLetter = letterRepository
			.saveAndFlush(new PublicLetter(reporter, 25, "안녕", pokeBall, UUID.randomUUID().toString()));
		// 작성자가 받은 신고와 작성자가 한 신고
		entityManager.persist(new PublicLetterReport(authorsLetter.getId(), reporter.getId()));
		entityManager.persist(new PublicLetterReport(reportersLetter.getId(), author.getId()));
		entityManager.persist(new ReplyOpening(author.getId(), 25));
		entityManager.flush();
		entityManager.clear();

		// 탈퇴 7일 뒤 실제 삭제는 users 행 하나만 지운다 (#91)
		entityManager.createNativeQuery("DELETE FROM users WHERE id = :id")
			.setParameter("id", author.getId())
			.executeUpdate();

		assertThat(letterRepository.findAll()).extracting(PublicLetter::getId)
			.containsExactly(reportersLetter.getId());
		assertThat(reportRepository.count()).isZero();
		assertThat(openingRepository.count()).isZero();
		assertThat(ballRepository.count()).isEqualTo(1);
	}

	@Test
	void 운영자가_확인한_편지는_신고가_쌓여도_숨기지_않는다() {
		PublicLetter letter = letterRepository
			.saveAndFlush(new PublicLetter(author, 25, "안녕", pokeBall, UUID.randomUUID().toString()));
		entityManager.createNativeQuery("UPDATE public_letters SET reviewed_at = NOW(6) WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.clear();

		PublicLetter reviewed = letterRepository.findById(letter.getId()).orElseThrow();
		reviewed.hideByReports();

		assertThat(reviewed.isHidden()).isFalse();
	}

	@Test
	void 확인하지_않은_편지는_신고로_숨긴다() {
		PublicLetter letter = new PublicLetter(author, 25, "안녕", pokeBall, UUID.randomUUID().toString());

		letter.hideByReports();

		assertThat(letter.isHidden()).isTrue();
	}

	private void insertReplyText(int dexNo, String text) {
		entityManager.createNativeQuery("INSERT INTO reply_texts (dex_no, text) VALUES (:dexNo, :text)")
			.setParameter("dexNo", dexNo)
			.setParameter("text", text)
			.executeUpdate();
	}

}
