package com.pokeletter.publicletter;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.auth.OAuth2LoginUser;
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
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/** 내가 보낸 포켓몬 편지 목록 (명세 6장, #406). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MyPublicLetterApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private static final Instant BEFORE_REVEAL = kst("2026-12-24T23:59:59");

	private static final Instant REVEAL = kst("2026-12-25T00:00:00");

	private static final String PATH = "/api/v1/me/public-letters";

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
	EntityManager entityManager;

	@MockitoBean
	Clock clock;

	private User sky;

	private User dew;

	private Ball ball;

	@BeforeEach
	void 포켓몬과_볼과_작성자를_만든다() {
		now(REVEAL);
		characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		characterRepository.save(new PackCharacter(38501, "pokemon", 385, "other", "지라치",
				"https://raw/sprites/pokemon/10999.png", (short) 9, "steel", "psychic", 5));
		characterRepository.save(new PackCharacter(38500, "pokemon", 385, "base", "지라치",
				"https://raw/sprites/pokemon/385.png", (short) 3, "steel", "psychic", 4));
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		sky = user("sky", "하늘");
		dew = user("dew", "이슬");
	}

	@Test
	void 내가_쓴_편지만_최근_것부터_내용과_받는_포켓몬과_함께_준다() throws Exception {
		PublicLetter older = letter(sky, 25, "피카츄 안녕", kst("2026-12-19T10:00:00"));
		PublicLetter newer = letter(sky, 385, "지라치야\n메리 크리스마스!", kst("2026-12-19T21:14:00"));
		letter(dew, 25, "다른 사람 편지", kst("2026-12-19T22:00:00"));

		mockMvc.perform(get(PATH).with(loginAs(sky)))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.letters", hasSize(2)))
			.andExpect(jsonPath("$.letters[0].letterId").value(newer.getId()))
			.andExpect(jsonPath("$.letters[0].pokemon.dexNo").value(385))
			.andExpect(jsonPath("$.letters[0].pokemon.name").value("지라치"))
			.andExpect(jsonPath("$.letters[0].pokemon.imageUrl").value("https://raw/sprites/pokemon/385.png"))
			.andExpect(jsonPath("$.letters[0].pokemon.shinyImageUrl").value("https://raw/sprites/pokemon/shiny/385.png"))
			.andExpect(jsonPath("$.letters[0].content").value("지라치야\n메리 크리스마스!"))
			.andExpect(jsonPath("$.letters[0].ball.ballId").value(4))
			.andExpect(jsonPath("$.letters[0].ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.letters[0].createdAt").value("2026-12-19T21:14:00+09:00"))
			.andExpect(jsonPath("$.letters[0].nickname").doesNotExist())
			.andExpect(jsonPath("$.letters[1].letterId").value(older.getId()))
			.andExpect(jsonPath("$.page.number").value(0))
			.andExpect(jsonPath("$.page.size").value(10))
			.andExpect(jsonPath("$.page.totalPages").value(1));
	}

	@Test
	void 숨긴_편지는_빼고_나만_보기_편지는_넣는다() throws Exception {
		hide(letter(sky, 25, "숨긴 편지", kst("2026-12-19T10:00:00")));
		PublicLetter kept = letter(sky, 25, "나만 보기 편지", kst("2026-12-19T11:00:00"));

		// 공개 설정을 고르지 않은 계정은 나만 보기다 (POL-PUB-14)
		mockMvc.perform(get(PATH).with(loginAs(sky)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.letters", hasSize(1)))
			.andExpect(jsonPath("$.letters[0].letterId").value(kept.getId()));
	}

	@Test
	void 열통씩_나누고_편지가_없으면_빈_목록이다() throws Exception {
		for (int i = 0; i < 11; i++) {
			letter(sky, 25, "편지 " + i, kst("2026-12-19T10:00:00").plusSeconds(i));
		}

		mockMvc.perform(get(PATH).with(loginAs(sky)).param("page", "1"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.letters", hasSize(1)))
			.andExpect(jsonPath("$.letters[0].content").value("편지 0"))
			.andExpect(jsonPath("$.page.number").value(1))
			.andExpect(jsonPath("$.page.totalPages").value(2));
		mockMvc.perform(get(PATH).with(loginAs(dew)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.letters", hasSize(0)))
			.andExpect(jsonPath("$.page.totalPages").value(0));
	}

	@Test
	void 공개_전에는_작성자도_볼_수_없다() throws Exception {
		now(BEFORE_REVEAL);
		letter(sky, 25, "피카츄 안녕", kst("2026-12-19T10:00:00"));

		mockMvc.perform(get(PATH).with(loginAs(sky)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"));
	}

	@Test
	void 로그인하지_않으면_401이고_음수_페이지는_400이다() throws Exception {
		mockMvc.perform(get(PATH))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
		mockMvc.perform(get(PATH).with(loginAs(sky)).param("page", "-1"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
	}

	private User user(String providerUserId, String nickname) {
		User user = new User(Provider.KAKAO, providerUserId);
		user.assignNickname(nickname);
		return userRepository.save(user);
	}

	/**
	 * 저장 시각은 DB가 정하므로 저장한 뒤 원하는 시각으로 바꾼다. DB 칸은 KST 벽시계 시각이라 문자열로 넣는다.
	 * 날짜 타입으로 넣으면 JVM 시간대 기준으로 바뀌어 UTC인 CI에서 9시간 어긋난다.
	 */
	private PublicLetter letter(User author, int dexNo, String content, Instant createdAt) {
		PublicLetter letter = letterRepository
			.saveAndFlush(new PublicLetter(author, dexNo, content, ball, UUID.randomUUID().toString()));
		entityManager.createNativeQuery("UPDATE public_letters SET created_at = CAST(:createdAt AS DATETIME(6)) WHERE id = :id")
			.setParameter("createdAt", LocalDateTime.ofInstant(createdAt, KST).toString())
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	private void hide(PublicLetter letter) {
		entityManager.createNativeQuery("UPDATE public_letters SET hidden = TRUE WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(KST);
	}

	private static Instant kst(String localDateTime) {
		return LocalDateTime.parse(localDateTime).atZone(KST).toInstant();
	}

	private static RequestPostProcessor loginAs(User user) {
		OAuth2LoginUser principal = new OAuth2LoginUser(user.getId(), user.getProvider());
		Authentication token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(),
				user.getProvider().name().toLowerCase());
		return authentication(token);
	}

}
