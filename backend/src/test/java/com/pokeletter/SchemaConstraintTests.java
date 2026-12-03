package com.pokeletter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.message.Message;
import com.pokeletter.message.MessageRepository;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

/** 마이그레이션(V1, V2)의 제약이 정책대로 동작하는지 확인한다. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Transactional
class SchemaConstraintTests {

	@Autowired
	UserRepository userRepository;

	@Autowired
	TreeRepository treeRepository;

	@Autowired
	PackCharacterRepository characterRepository;

	@Autowired
	BallRepository ballRepository;

	@Autowired
	MessageRepository messageRepository;

	@Autowired
	EntityManager entityManager;

	@Test
	void 같은_제공자의_같은_계정은_한_번만_저장된다() {
		userRepository.saveAndFlush(new User(Provider.KAKAO, "12345"));

		assertThatThrownBy(() -> userRepository.saveAndFlush(new User(Provider.KAKAO, "12345")))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 다른_제공자라면_고유_ID가_같아도_별도_계정이다() {
		userRepository.saveAndFlush(new User(Provider.KAKAO, "12345"));
		userRepository.saveAndFlush(new User(Provider.GOOGLE, "12345"));

		assertThat(userRepository.count()).isEqualTo(2);
	}

	@Test
	void 계정당_트리는_하나만_만들_수_있다() {
		User owner = userRepository.saveAndFlush(new User(Provider.GOOGLE, "owner"));
		treeRepository.saveAndFlush(new Tree("aB3dE5fG7h", owner));

		assertThatThrownBy(() -> treeRepository.saveAndFlush(new Tree("Zz9yY8xX7w", owner)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 공유_ID는_영숫자_10자만_허용한다() {
		User owner = userRepository.saveAndFlush(new User(Provider.GOOGLE, "owner"));

		assertThatThrownBy(() -> treeRepository.saveAndFlush(new Tree("short-id!!", owner)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 공유_ID는_대소문자가_다르면_다른_트리다() {
		// MySQL 기본 콜레이션은 대소문자를 구분하지 않아, 컬럼을 utf8mb4_bin으로 두었다
		treeRepository.saveAndFlush(
				new Tree("aB3dE5fG7h", userRepository.saveAndFlush(new User(Provider.GOOGLE, "a"))));
		treeRepository.saveAndFlush(
				new Tree("AB3DE5FG7H", userRepository.saveAndFlush(new User(Provider.GOOGLE, "b"))));

		assertThat(treeRepository.findByPublicId("aB3dE5fG7h"))
			.get()
			.extracting(tree -> tree.getOwner().getProviderUserId())
			.isEqualTo("a");
		assertThat(treeRepository.findByPublicId("AB3DE5FG7H"))
			.get()
			.extracting(tree -> tree.getOwner().getProviderUserId())
			.isEqualTo("b");
	}

	@Test
	void 제공자_고유_ID는_대소문자를_구분한다() {
		// 네이버 고유 ID는 대소문자가 섞인 문자열이다
		userRepository.saveAndFlush(new User(Provider.NAVER, "abcDEF123"));
		userRepository.saveAndFlush(new User(Provider.NAVER, "ABCdef123"));

		assertThat(userRepository.findByProviderAndProviderUserId(Provider.NAVER, "abcDEF123")).isPresent();
		assertThat(userRepository.count()).isEqualTo(2);
	}

	@Test
	void 공백뿐인_닉네임은_저장되지_않는다() {
		User owner = new User(Provider.GOOGLE, "owner");
		owner.assignNickname("   ");

		assertThatThrownBy(() -> userRepository.saveAndFlush(owner))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 닉네임은_트리를_만들기_전에는_없어도_된다() {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "new-user"));
		entityManager.clear();

		assertThat(userRepository.findById(user.getId())).get().extracting(User::getNickname).isNull();
	}

	@Test
	void 계정을_지우면_트리와_메시지도_함께_지워진다() {
		User owner = userRepository.saveAndFlush(new User(Provider.KAKAO, "owner"));
		Tree tree = treeRepository.saveAndFlush(new Tree("aB3dE5fG7h", owner));
		PackCharacter pikachu = characterRepository.saveAndFlush(pikachu());
		Ball pokeBall = ballRepository.saveAndFlush(pokeBall());
		messageRepository.saveAndFlush(
				new Message(tree, requestId(), "이슬", "메리 크리스마스!", pikachu, false, pokeBall));
		entityManager.clear();

		// 탈퇴(POL-PRV-03)는 users 행 삭제 하나로 끝나야 한다. 나머지는 DB의 ON DELETE CASCADE가 지운다
		entityManager.createNativeQuery("DELETE FROM users WHERE id = :id")
			.setParameter("id", owner.getId())
			.executeUpdate();

		assertThat(treeRepository.count()).isZero();
		assertThat(messageRepository.count()).isZero();
		assertThat(characterRepository.count()).isEqualTo(1);
		assertThat(ballRepository.count()).isEqualTo(1);
	}

	@Test
	void 한글_닉네임은_글자_수_기준으로_10자까지_저장된다() {
		Tree tree = treeRepository.saveAndFlush(
				new Tree("aB3dE5fG7h", userRepository.saveAndFlush(new User(Provider.KAKAO, "o"))));
		PackCharacter pikachu = characterRepository.saveAndFlush(pikachu());
		Ball pokeBall = ballRepository.saveAndFlush(pokeBall());

		messageRepository.saveAndFlush(
				new Message(tree, requestId(), "가나다라마바사아자차", "내용", pikachu, false, pokeBall));

		assertThatThrownBy(() -> messageRepository.saveAndFlush(
				new Message(tree, requestId(), "가나다라마바사아자차카", "내용", pikachu, false, pokeBall)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 없는_볼로는_메시지를_저장할_수_없다() {
		Tree tree = treeRepository.saveAndFlush(
				new Tree("aB3dE5fG7h", userRepository.saveAndFlush(new User(Provider.KAKAO, "o"))));
		PackCharacter pikachu = characterRepository.saveAndFlush(pikachu());

		Ball pokeBall = ballRepository.saveAndFlush(pokeBall());
		String insert = "INSERT INTO messages (tree_id, request_id, nickname, content, character_id, ball_id)"
				+ " VALUES (:tree, :requestId, '이슬', '내용', :character, :ball)";

		// 같은 문장이 있는 볼로는 저장되므로, 실패 원인이 볼뿐임을 확인한다
		entityManager.createNativeQuery(insert)
			.setParameter("tree", tree.getId())
			.setParameter("requestId", requestId())
			.setParameter("character", pikachu.getId())
			.setParameter("ball", pokeBall.getId())
			.executeUpdate();

		assertThatThrownBy(() -> entityManager.createNativeQuery(insert)
			.setParameter("tree", tree.getId())
			.setParameter("requestId", requestId())
			.setParameter("character", pikachu.getId())
			.setParameter("ball", 9999)
			.executeUpdate())
			.isInstanceOf(PersistenceException.class);
	}

	@Test
	void 같은_트리에는_같은_요청_번호를_두_번_저장할_수_없다() {
		Tree tree = treeRepository.saveAndFlush(
				new Tree("aB3dE5fG7h", userRepository.saveAndFlush(new User(Provider.KAKAO, "o"))));
		PackCharacter pikachu = characterRepository.saveAndFlush(pikachu());
		Ball pokeBall = ballRepository.saveAndFlush(pokeBall());
		String requestId = requestId();
		messageRepository.saveAndFlush(new Message(tree, requestId, "이슬", "내용", pikachu, false, pokeBall));

		assertThatThrownBy(() -> messageRepository
			.saveAndFlush(new Message(tree, requestId, "이슬", "다른 내용", pikachu, false, pokeBall)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 다른_트리에는_같은_요청_번호를_저장할_수_있다() {
		Tree first = treeRepository.saveAndFlush(
				new Tree("aB3dE5fG7h", userRepository.saveAndFlush(new User(Provider.KAKAO, "first"))));
		Tree second = treeRepository.saveAndFlush(
				new Tree("Zx9Yw8Vu7t", userRepository.saveAndFlush(new User(Provider.KAKAO, "second"))));
		PackCharacter pikachu = characterRepository.saveAndFlush(pikachu());
		Ball pokeBall = ballRepository.saveAndFlush(pokeBall());
		String requestId = requestId();

		messageRepository.saveAndFlush(new Message(first, requestId, "이슬", "내용", pikachu, false, pokeBall));
		messageRepository.saveAndFlush(new Message(second, requestId, "이슬", "내용", pikachu, false, pokeBall));

		assertThat(messageRepository.count()).isEqualTo(2);
	}

	@Test
	void 이로치_여부를_저장하고_따로_정하지_않으면_이로치가_아니다() {
		Tree tree = treeRepository.saveAndFlush(
				new Tree("aB3dE5fG7h", userRepository.saveAndFlush(new User(Provider.KAKAO, "o"))));
		PackCharacter pikachu = characterRepository.saveAndFlush(pikachu());
		Ball pokeBall = ballRepository.saveAndFlush(pokeBall());
		Message shiny = messageRepository
			.saveAndFlush(new Message(tree, requestId(), "이슬", "내용", pikachu, true, pokeBall));
		entityManager.createNativeQuery("INSERT INTO messages (tree_id, request_id, nickname, content, character_id, ball_id)"
				+ " VALUES (:tree, :requestId, '웅이', '내용', :character, :ball)")
			.setParameter("tree", tree.getId())
			.setParameter("requestId", requestId())
			.setParameter("character", pikachu.getId())
			.setParameter("ball", pokeBall.getId())
			.executeUpdate();
		entityManager.clear();

		assertThat(messageRepository.findById(shiny.getId())).get().extracting(Message::isShiny).isEqualTo(true);
		assertThat(messageRepository.findAll()).filteredOn(m -> m.getNickname().equals("웅이"))
			.singleElement()
			.extracting(Message::isShiny)
			.isEqualTo(false);
	}

	@Test
	void 시각은_KST_벽시계_시각으로_저장된다() {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "kst"));
		String expected = user.getCreatedAt()
			.atZone(java.time.ZoneId.of("Asia/Seoul"))
			.toLocalDateTime()
			.format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));

		Object stored = entityManager
			.createNativeQuery("SELECT DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') FROM users WHERE id = :id")
			.setParameter("id", user.getId())
			.getSingleResult();

		// 운영자가 SQL로 볼 때 9시간을 더하지 않아도 되게 한다 (TD-13)
		assertThat(stored).isEqualTo(expected);
		// 다시 읽어도 같은 순간이다
		entityManager.clear();
		assertThat(userRepository.findById(user.getId())).get()
			.extracting(User::getCreatedAt)
			.isEqualTo(user.getCreatedAt().truncatedTo(java.time.temporal.ChronoUnit.MICROS));
	}

	@Test
	void DB가_직접_채운_시각도_KST다() {
		Object diffMinutes = entityManager
			.createNativeQuery("SELECT TIMESTAMPDIFF(MINUTE, UTC_TIMESTAMP(), NOW())")
			.getSingleResult();

		assertThat(((Number) diffMinutes).longValue()).isEqualTo(9 * 60);
	}

	private static String requestId() {
		return java.util.UUID.randomUUID().toString();
	}

	@Test
	void 같은_팩의_같은_도감번호와_폼은_한_번만_저장된다() {
		characterRepository.saveAndFlush(pikachu());

		assertThatThrownBy(() -> characterRepository.saveAndFlush(new PackCharacter(
				2501, "pokemon", 25, "base", "피카츄", "https://example.com/25.png", (short) 1, "electric", null, 2501)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 리전폼은_코드로만_구분하고_화면_이름은_원래_이름_그대로다() {
		characterRepository.saveAndFlush(tauros(12800, "base"));
		characterRepository.saveAndFlush(tauros(12801, "paldea-combat"));
		characterRepository.saveAndFlush(tauros(12802, "paldea-blaze"));
		characterRepository.saveAndFlush(tauros(12803, "paldea-aqua"));

		assertThat(characterRepository.findAll()).hasSize(4)
			.allSatisfy(tauros -> assertThat(tauros.getNameKo()).isEqualTo("켄타로스"));
	}

	@Test
	void 세대는_1부터_9까지만_허용한다() {
		assertThatThrownBy(() -> characterRepository.saveAndFlush(new PackCharacter(
				2500, "pokemon", 25, "base", "피카츄", "https://example.com/25.png", (short) 10, "electric", null, 2500)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void 볼은_PokeAPI_아이템_이름으로_한_번만_저장되고_히스이_볼은_이름으로_구분한다() {
		ballRepository.saveAndFlush(pokeBall());
		ballRepository.saveAndFlush(new Ball(1785, "lapoke-ball", "몬스터볼(히스이)", "https://example.com/la.png", 2));

		assertThatThrownBy(() -> ballRepository.saveAndFlush(
				new Ball(9999, "poke-ball", "몬스터볼", "https://example.com/dup.png", 3)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	private static PackCharacter pikachu() {
		return new PackCharacter(2500, "pokemon", 25, "base", "피카츄", "https://example.com/25.png", (short) 1,
				"electric", null, 2500);
	}

	private static PackCharacter tauros(int id, String form) {
		return new PackCharacter(id, "pokemon", 128, form, "켄타로스", "https://example.com/128.png", (short) 9,
				"fighting", null, id);
	}

	private static Ball pokeBall() {
		return new Ball(4, "poke-ball", "몬스터볼", "https://example.com/poke-ball.png", 1);
	}

}
