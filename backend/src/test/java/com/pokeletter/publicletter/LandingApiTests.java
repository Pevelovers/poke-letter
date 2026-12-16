package com.pokeletter.publicletter;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/** 랜딩 인기 트리 (명세 6장 GET /landing, POL-LND-01·02, #111). 지금은 15:00이라 집계 구간은 12:00~15:00이다 (3시간 구간, #272). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LandingApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	@Autowired
	MockMvc mockMvc;

	@Autowired
	UserRepository userRepository;

	@Autowired
	PublicLetterRepository letterRepository;

	@Autowired
	PackCharacterRepository characterRepository;

	@Autowired
	BallRepository ballRepository;

	@Autowired
	LandingService landingService;

	@Autowired
	EntityManager entityManager;

	@MockitoBean
	Clock clock;

	private User sky;

	private Ball ball;

	@BeforeEach
	void 포켓몬과_작성자를_만든다() {
		landingService.clearCache();
		now(kst("2026-12-20T15:00:00"));
		characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		characterRepository.save(new PackCharacter(2600, "pokemon", 26, "base", "라이츄",
				"https://raw/sprites/pokemon/26.png", (short) 1, "electric", null, 2));
		characterRepository.save(new PackCharacter(38500, "pokemon", 385, "base", "지라치",
				"https://raw/sprites/pokemon/385.png", (short) 3, "steel", "psychic", 3));
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		sky = user("sky", "하늘");
	}

	@Test
	void 트리가_하나도_없으면_popular는_null이다() throws Exception {
		landing().andExpect(status().isOk()).andExpect(jsonPath("$.popular").value(nullValue()));
	}

	@Test
	void 방금_끝난_3시간_구간에서_가장_많이_받은_트리를_준다() throws Exception {
		letter(25, "2026-12-20T12:00:00");
		letter(25, "2026-12-20T14:59:59");
		letter(385, "2026-12-20T13:00:00");
		// 누적은 라이츄가 많지만 앞 구간(11:59)이라 세지 않는다. 지금 구간(15:00 이후)도 세지 않는다
		for (int i = 0; i < 5; i++) {
			letter(26, "2026-12-20T11:59:59");
		}
		letter(26, "2026-12-20T15:00:00");

		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(25))
			.andExpect(jsonPath("$.popular.pokemon.name").value("피카츄"))
			.andExpect(jsonPath("$.popular.letterCount").value(2))
			.andExpect(jsonPath("$.popular.basis").value("RECENT"))
			.andExpect(jsonPath("$.popular.from").value("2026-12-20T12:00:00+09:00"))
			.andExpect(jsonPath("$.popular.to").value("2026-12-20T15:00:00+09:00"));
	}

	@Test
	void 숨긴_편지와_탈퇴_유예_중인_작성자의_편지는_세지_않는다() throws Exception {
		letter(25, "2026-12-20T13:00:00");
		for (int i = 0; i < 3; i++) {
			hide(letter(385, "2026-12-20T13:30:00"));
		}
		User leaving = user("leaving", "떠남");
		for (int i = 0; i < 3; i++) {
			letter(leaving, 26, "2026-12-20T13:30:00");
		}
		leaving.requestWithdrawal(kst("2026-12-20T14:00:00"));
		entityManager.flush();

		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(25))
			.andExpect(jsonPath("$.popular.letterCount").value(1));
	}

	@Test
	void 구간에_편지가_없으면_누적_1등을_준다() throws Exception {
		for (int i = 0; i < 3; i++) {
			letter(26, "2026-12-19T10:00:00");
		}
		letter(25, "2026-12-19T11:00:00");

		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(26))
			.andExpect(jsonPath("$.popular.letterCount").value(3))
			.andExpect(jsonPath("$.popular.basis").value("ALL_TIME"))
			.andExpect(jsonPath("$.popular.from").value(nullValue()))
			.andExpect(jsonPath("$.popular.to").value(nullValue()));
	}

	@Test
	void 구간_1등이_같으면_누적_편지가_많은_트리를_준다() throws Exception {
		letter(25, "2026-12-20T13:00:00");
		letter(385, "2026-12-20T13:30:00");
		letter(385, "2026-12-19T08:00:00");

		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(385))
			.andExpect(jsonPath("$.popular.letterCount").value(1));
	}

	@Test
	void 결과는_다음_구간까지_고정하고_새_구간에서_다시_센다() throws Exception {
		letter(25, "2026-12-20T13:00:00");
		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(25));

		// 집계 뒤에 같은 구간 편지가 늘어도 이번 구간(15:00~18:00) 동안은 그대로다
		letter(385, "2026-12-20T13:30:00");
		letter(385, "2026-12-20T14:00:00");
		now(kst("2026-12-20T17:59:59"));
		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(25));

		// 18:00부터는 15:00~18:00을 센다
		letter(26, "2026-12-20T16:00:00");
		now(kst("2026-12-20T18:00:00"));
		landing().andExpect(jsonPath("$.popular.pokemon.dexNo").value(26))
			.andExpect(jsonPath("$.popular.from").value("2026-12-20T15:00:00+09:00"));
	}

	private ResultActions landing() throws Exception {
		return mockMvc.perform(get("/api/v1/landing"));
	}

	private User user(String providerUserId, String nickname) {
		User user = new User(Provider.KAKAO, providerUserId);
		user.assignNickname(nickname);
		return userRepository.save(user);
	}

	private PublicLetter letter(int dexNo, String createdAt) {
		return letter(sky, dexNo, createdAt);
	}

	private PublicLetter letter(User author, int dexNo, String createdAt) {
		PublicLetter letter = letterRepository
			.saveAndFlush(new PublicLetter(author, dexNo, "편지", ball, UUID.randomUUID().toString()));
		entityManager.createNativeQuery("UPDATE public_letters SET created_at = CAST(:createdAt AS DATETIME(6)) WHERE id = :id")
			.setParameter("createdAt", LocalDateTime.parse(createdAt).toString())
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	private PublicLetter hide(PublicLetter letter) {
		entityManager.createNativeQuery("UPDATE public_letters SET hidden = TRUE WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(KST);
	}

	private static Instant kst(String localDateTime) {
		return LocalDateTime.parse(localDateTime).atZone(KST).toInstant();
	}

}
