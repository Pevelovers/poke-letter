package com.pokeletter.publicletter;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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

/**
 * 포켓몬 트리 찾기의 인기 포켓몬 (명세 6장 GET /pokemon-trees/popular, #271, #286). 지금은 15:00이라 집계 구간은 12:00~15:00이다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PopularTreesApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private static final int[] DEX = { 1, 4, 7, 25, 26, 133, 385 };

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
		for (int i = 0; i < DEX.length; i++) {
			int dex = DEX[i];
			characterRepository.save(new PackCharacter(dex * 100, "pokemon", dex, "base", "포켓몬" + dex,
					"https://raw/sprites/pokemon/" + dex + ".png", (short) 1, "normal", null, i + 1));
		}
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		sky = user("sky", "하늘");
	}

	@Test
	void 트리가_하나도_없으면_빈_목록이다() throws Exception {
		popular().andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "max-age=60, public"))
			.andExpect(jsonPath("$.basis").value("ALL_TIME"))
			.andExpect(jsonPath("$.from").value(nullValue()))
			.andExpect(jsonPath("$.to").value(nullValue()))
			.andExpect(jsonPath("$.trees.length()").value(0));
	}

	@Test
	void 방금_끝난_구간의_편지_수로_1_1_2_3위를_매기고_편지_수는_누적이다() throws Exception {
		// 구간(12:00~15:00) 편지 수: 25=3, 133=3, 4=2, 1=1, 7=1, 26=0(구간 밖만)
		letters(25, "2026-12-20T13:00:00", 3);
		letters(133, "2026-12-20T13:00:00", 3);
		letters(4, "2026-12-20T13:00:00", 2);
		letters(1, "2026-12-20T13:00:00", 1);
		letters(7, "2026-12-20T13:00:00", 1);
		// 누적만 늘린다 (구간 밖). 같은 순위 안에서는 누적이 많은 쪽이 앞이다
		letters(133, "2026-12-19T10:00:00", 5);
		letters(7, "2026-12-19T10:00:00", 2);
		letters(26, "2026-12-20T11:59:59", 9);
		letters(26, "2026-12-20T15:00:00", 1);

		popular().andExpect(jsonPath("$.basis").value("RECENT"))
			.andExpect(jsonPath("$.from").value("2026-12-20T12:00:00+09:00"))
			.andExpect(jsonPath("$.to").value("2026-12-20T15:00:00+09:00"))
			.andExpect(jsonPath("$.trees.length()").value(5))
			.andExpect(jsonPath("$.trees[0].dexNo").value(133))
			.andExpect(jsonPath("$.trees[0].rank").value(1))
			.andExpect(jsonPath("$.trees[0].letterCount").value(8))
			.andExpect(jsonPath("$.trees[1].dexNo").value(25))
			.andExpect(jsonPath("$.trees[1].rank").value(1))
			.andExpect(jsonPath("$.trees[1].letterCount").value(3))
			.andExpect(jsonPath("$.trees[2].dexNo").value(4))
			.andExpect(jsonPath("$.trees[2].rank").value(2))
			.andExpect(jsonPath("$.trees[3].dexNo").value(7))
			.andExpect(jsonPath("$.trees[3].rank").value(3))
			.andExpect(jsonPath("$.trees[3].letterCount").value(3))
			.andExpect(jsonPath("$.trees[4].dexNo").value(1))
			.andExpect(jsonPath("$.trees[4].rank").value(3));
	}

	@Test
	void 순위는_3위까지만_준다() throws Exception {
		letters(25, "2026-12-20T13:00:00", 4);
		letters(133, "2026-12-20T13:00:00", 3);
		letters(4, "2026-12-20T13:00:00", 2);
		letters(1, "2026-12-20T13:00:00", 1);

		popular().andExpect(jsonPath("$.trees.length()").value(3))
			.andExpect(jsonPath("$.trees[2].dexNo").value(4))
			.andExpect(jsonPath("$.trees[2].rank").value(3));
	}

	@Test
	void 공동_순위가_많으면_누적_편지_수와_도감_번호_순으로_5개만_준다() throws Exception {
		for (int dex : DEX) {
			letters(dex, "2026-12-20T13:00:00", 1);
		}
		letters(385, "2026-12-19T10:00:00", 2);

		popular().andExpect(jsonPath("$.trees.length()").value(5))
			.andExpect(jsonPath("$.trees[*].rank").value(everyItem(is(1))))
			.andExpect(jsonPath("$.trees[0].dexNo").value(385))
			.andExpect(jsonPath("$.trees[1].dexNo").value(1))
			.andExpect(jsonPath("$.trees[4].dexNo").value(25));
	}

	@Test
	void 구간에_편지를_받은_트리가_적으면_있는_만큼만_준다() throws Exception {
		letters(25, "2026-12-20T13:00:00", 2);
		letters(133, "2026-12-19T10:00:00", 9);

		popular().andExpect(jsonPath("$.basis").value("RECENT"))
			.andExpect(jsonPath("$.trees.length()").value(1))
			.andExpect(jsonPath("$.trees[0].dexNo").value(25));
	}

	@Test
	void 구간에_편지가_없으면_누적으로_매긴다() throws Exception {
		letters(133, "2026-12-19T10:00:00", 3);
		letters(25, "2026-12-19T11:00:00", 1);

		popular().andExpect(jsonPath("$.basis").value("ALL_TIME"))
			.andExpect(jsonPath("$.from").value(nullValue()))
			.andExpect(jsonPath("$.trees[0].dexNo").value(133))
			.andExpect(jsonPath("$.trees[0].letterCount").value(3))
			.andExpect(jsonPath("$.trees[1].dexNo").value(25))
			.andExpect(jsonPath("$.trees[1].rank").value(2));
	}

	@Test
	void 숨긴_편지와_탈퇴_유예_중인_작성자의_편지는_세지_않는다() throws Exception {
		letters(25, "2026-12-20T13:00:00", 1);
		for (int i = 0; i < 3; i++) {
			hide(letter(385, "2026-12-20T13:30:00"));
		}
		User leaving = user("leaving", "떠남");
		for (int i = 0; i < 3; i++) {
			letter(leaving, 26, "2026-12-20T13:30:00");
		}
		leaving.requestWithdrawal(kst("2026-12-20T14:00:00"));
		entityManager.flush();

		popular().andExpect(jsonPath("$.trees.length()").value(1))
			.andExpect(jsonPath("$.trees[0].dexNo").value(25));
	}

	@Test
	void 결과는_다음_구간까지_고정하고_랜딩과_같은_집계를_쓴다() throws Exception {
		letters(25, "2026-12-20T13:00:00", 1);
		popular().andExpect(jsonPath("$.trees[0].dexNo").value(25));
		mockMvc.perform(get("/api/v1/landing")).andExpect(jsonPath("$.popular.pokemon.dexNo").value(25));

		// 집계 뒤에 같은 구간 편지가 늘어도 이번 구간(15:00~18:00) 동안은 그대로다
		letters(133, "2026-12-20T14:00:00", 2);
		now(kst("2026-12-20T17:59:59"));
		popular().andExpect(jsonPath("$.trees.length()").value(1));

		// 18:00부터는 15:00~18:00을 센다
		letters(4, "2026-12-20T16:00:00", 1);
		now(kst("2026-12-20T18:00:00"));
		popular().andExpect(jsonPath("$.trees.length()").value(1))
			.andExpect(jsonPath("$.trees[0].dexNo").value(4))
			.andExpect(jsonPath("$.from").value("2026-12-20T15:00:00+09:00"));
	}

	private ResultActions popular() throws Exception {
		return mockMvc.perform(get("/api/v1/pokemon-trees/popular"));
	}

	private void letters(int dexNo, String createdAt, int count) {
		for (int i = 0; i < count; i++) {
			letter(dexNo, createdAt);
		}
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
