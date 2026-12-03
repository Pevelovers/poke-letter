package com.pokeletter.unite;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pokeletter.TestcontainersConfiguration;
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

/** V5 마이그레이션의 제약이 정책대로 동작하는지 (#103). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Transactional
class UniteSchemaTests {

	@Autowired
	UniteCharacterRepository characterRepository;

	@Autowired
	UniteLetterRepository letterRepository;

	@Autowired
	UniteLetterReportRepository reportRepository;

	@Autowired
	UserRepository userRepository;

	@Autowired
	EntityManager entityManager;

	private UniteCharacter absol;

	@BeforeEach
	void 포켓몬을_만든다() {
		absol = characterRepository.saveAndFlush(new UniteCharacter(35900, 359, "base", "앱솔", "absol", 1));
	}

	@Test
	void 이미지_주소는_slug로_만든다() {
		assertThat(absol.fullImagePath()).isEqualTo("/unite/full/absol.webp");
		assertThat(absol.stampImagePath()).isEqualTo("/unite/stamp/absol.webp");
	}

	@Test
	void slug는_하나다() {
		assertThatThrownBy(() -> characterRepository
			.saveAndFlush(new UniteCharacter(35901, 359, "mega", "앱솔", "absol", 2)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 같은_도감_번호와_폼은_한_번만_저장된다() {
		assertThatThrownBy(() -> characterRepository
			.saveAndFlush(new UniteCharacter(35902, 359, "base", "앱솔", "absol-2", 2)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void slug는_소문자_숫자와_단어_사이_하이픈만_된다() {
		characterRepository.saveAndFlush(new UniteCharacter(15001, 150, "mega-x", "뮤츠", "mewtwo-mega-x", 2));
		characterRepository.saveAndFlush(new UniteCharacter(12200, 122, "base", "마임맨", "mr-mime", 3));

		for (String slug : new String[] { "Absol", "mr mime", "mr_mime", "-absol", "absol-", "mr--mime", "앱솔" }) {
			assertThatThrownBy(() -> characterRepository
				.saveAndFlush(new UniteCharacter(99900 + slug.length(), 999, slug, "x", slug, 9)))
				.as(slug)
				.isInstanceOf(DataIntegrityViolationException.class);
			entityManager.clear();
		}
	}

	@Test
	void 편지의_요청_번호는_표_전체에서_하나다() {
		String requestId = UUID.randomUUID().toString();
		letterRepository.saveAndFlush(new UniteLetter(requestId, "트레이너", "고마웠어", absol));

		assertThatThrownBy(() -> letterRepository
			.saveAndFlush(new UniteLetter(requestId, "다른사람", "안녕", absol)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 편지는_처음에_숨겨지지_않는다() {
		UniteLetter letter = letterRepository
			.saveAndFlush(new UniteLetter(UUID.randomUUID().toString(), "트레이너", "고마웠어", absol));
		entityManager.clear();

		assertThat(letterRepository.findById(letter.getId())).get().satisfies(saved -> {
			assertThat(saved.isHidden()).isFalse();
			assertThat(saved.getReviewedAt()).isNull();
			assertThat(saved.getCreatedAt()).isNotNull();
		});
	}

	@Test
	void 신고는_같은_사람마다_한_건이고_신고자가_지워지면_함께_지워진다() {
		UniteLetter letter = letterRepository
			.saveAndFlush(new UniteLetter(UUID.randomUUID().toString(), "트레이너", "고마웠어", absol));
		User reporter = userRepository.saveAndFlush(new User(Provider.KAKAO, "reporter"));
		entityManager.persist(new UniteLetterReport(letter.getId(), reporter.getId()));
		entityManager.flush();
		entityManager.clear();

		assertThatThrownBy(() -> {
			entityManager.persist(new UniteLetterReport(letter.getId(), reporter.getId()));
			entityManager.flush();
		}).isInstanceOf(RuntimeException.class);
		entityManager.clear();

		entityManager.createNativeQuery("DELETE FROM users WHERE id = :id")
			.setParameter("id", reporter.getId())
			.executeUpdate();

		assertThat(reportRepository.count()).isZero();
		assertThat(letterRepository.count()).isEqualTo(1);
	}

	@Test
	void 편지를_지우면_신고도_지워진다() {
		UniteLetter letter = letterRepository
			.saveAndFlush(new UniteLetter(UUID.randomUUID().toString(), "트레이너", "고마웠어", absol));
		User reporter = userRepository.saveAndFlush(new User(Provider.KAKAO, "reporter"));
		entityManager.persist(new UniteLetterReport(letter.getId(), reporter.getId()));
		entityManager.flush();
		entityManager.clear();

		entityManager.createNativeQuery("DELETE FROM unite_letters WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();

		assertThat(reportRepository.count()).isZero();
	}

	@Test
	void 운영자가_확인한_편지는_신고로_숨기지_않는다() {
		UniteLetter letter = new UniteLetter(UUID.randomUUID().toString(), "트레이너", "고마웠어", absol);
		letter.hideByReports();
		assertThat(letter.isHidden()).isTrue();

		UniteLetter saved = letterRepository
			.saveAndFlush(new UniteLetter(UUID.randomUUID().toString(), "트레이너", "고마웠어", absol));
		entityManager.createNativeQuery("UPDATE unite_letters SET reviewed_at = NOW(6) WHERE id = :id")
			.setParameter("id", saved.getId())
			.executeUpdate();
		entityManager.clear();
		UniteLetter reviewed = letterRepository.findById(saved.getId()).orElseThrow();
		reviewed.hideByReports();

		assertThat(reviewed.isHidden()).isFalse();
	}

}
