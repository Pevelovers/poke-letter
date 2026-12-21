package com.pokeletter.publicletter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/** 포켓몬에게 편지 쓰기 (명세 6장, TD-16, #107). 동시 요청은 {@link PublicLetterWriteConcurrencyTests}. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PublicLetterWriteApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private static final Instant NOW = kst("2026-12-20T17:00:00");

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

	private Ball ball;

	@BeforeEach
	void 포켓몬과_볼과_작성자를_만든다() {
		now(NOW);
		for (int dexNo : new int[] { 25, 26, 385, 133 }) {
			characterRepository.save(new PackCharacter(dexNo * 100, "pokemon", dexNo, "base", "포켓몬" + dexNo,
					"https://raw/sprites/pokemon/" + dexNo + ".png", (short) 1, "normal", null, dexNo));
		}
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		sky = new User(Provider.KAKAO, "sky");
		sky.assignNickname("하늘");
		sky = userRepository.saveAndFlush(sky);
	}

	@Test
	void 처음_쓰면_201과_장식과_갱신된_한도를_준다() throws Exception {
		String requestId = UUID.randomUUID().toString();

		mockMvc.perform(write(sky, 385, body(requestId, "지라치야 메리 크리스마스!")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.letter.letterId").isNumber())
			.andExpect(jsonPath("$.letter.nickname").value("하늘"))
			.andExpect(jsonPath("$.letter.ball.ballId").value(4))
			.andExpect(jsonPath("$.letter.ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.letter.mine").value(true))
			.andExpect(jsonPath("$.letter.locked").value(false))
			.andExpect(jsonPath("$.letter.createdAt").value("2026-12-20T17:00:00+09:00"))
			.andExpect(jsonPath("$.letter.content").doesNotExist())
			.andExpect(jsonPath("$.me.limit").value(3))
			.andExpect(jsonPath("$.me.sentInWindow").value(1))
			.andExpect(jsonPath("$.me.sentToThisPokemonInWindow").value(true))
			.andExpect(jsonPath("$.me.windowEndsAt").value("2026-12-20T18:00:00+09:00"))
			.andExpect(jsonPath("$.me.replyReserved").value(true))
			.andExpect(jsonPath("$.me.nicknameRequired").value(false));

		PublicLetter saved = letterRepository.findAll().getFirst();
		assertThat(saved.getAuthor().getId()).isEqualTo(sky.getId());
		assertThat(saved.getDexNo()).isEqualTo(385);
		assertThat(saved.getContent()).isEqualTo("지라치야 메리 크리스마스!");
		assertThat(saved.getRequestId()).isEqualTo(requestId);
		assertThat(saved.isHidden()).isFalse();
	}

	@Test
	void 욕설은_가려서_저장한다() throws Exception {
		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "이 씨 발 진짜")))
			.andExpect(status().isCreated());

		assertThat(letterRepository.findAll().getFirst().getContent()).isEqualTo("이 * * 진짜");
	}

	@Test
	void 가리기를_허락하지_않으면_422와_칸_이름만_주고_저장하지_않는다() throws Exception {
		mockMvc.perform(write(sky, 25, """
				{"requestId":"%s","content":"씨발","ballId":4,"allowMasking":false}
				""".formatted(UUID.randomUUID())))
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_CONTENT"))
			.andExpect(jsonPath("$.fields.content").value("부적절한 표현이 있어요."))
			.andExpect(content().string(not(containsString("씨발"))));

		assertThat(letterRepository.count()).isZero();
	}

	@Test
	void 같은_요청_번호로_다시_보내면_200과_처음_편지를_돌려주고_한도를_세지_않는다() throws Exception {
		String first = UUID.randomUUID().toString();
		long letterId = id(mockMvc.perform(write(sky, 25, body(first, "처음"))).andReturn().getResponse()
			.getContentAsString());
		mockMvc.perform(write(sky, 26, body(UUID.randomUUID().toString(), "두 번째")))
			.andExpect(status().isCreated());
		mockMvc.perform(write(sky, 385, body(UUID.randomUUID().toString(), "세 번째")))
			.andExpect(status().isCreated());

		// 구간 한도 3통을 다 썼어도 같은 요청 번호의 재요청은 처음 편지를 돌려준다
		mockMvc.perform(write(sky, 25, body(first, "바뀐 내용")))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.letter.letterId").value(letterId))
			.andExpect(jsonPath("$.me.sentInWindow").value(3));

		assertThat(letterRepository.count()).isEqualTo(3);
	}

	@Test
	void 이번_구간에_3통을_보냈으면_409_LETTER_LIMIT이고_숨긴_편지도_센다() throws Exception {
		// 지금은 17:00이라 구간은 15:00~18:00이다
		letter(25, kst("2026-12-20T15:00:00"));
		hide(letter(26, kst("2026-12-20T15:30:00")));
		letter(385, kst("2026-12-20T16:00:00"));

		mockMvc.perform(write(sky, 133, body(UUID.randomUUID().toString(), "네 번째")))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("LETTER_LIMIT"));
	}

	@Test
	void 지난_구간에_보낸_편지는_이번_구간_한도에_넣지_않는다() throws Exception {
		letter(25, kst("2026-12-20T14:59:59"));
		letter(26, kst("2026-12-20T15:30:00"));
		letter(385, kst("2026-12-20T16:00:00"));

		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "이번 구간 피카츄")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.me.sentInWindow").value(3));
	}

	@Test
	void 이번_구간에_같은_포켓몬에게_보냈으면_409_POKEMON_LETTER_LIMIT이고_다음_구간에는_보낼_수_있다() throws Exception {
		letter(25, kst("2026-12-20T15:30:00"));

		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "또 피카츄")))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("POKEMON_LETTER_LIMIT"));

		now(kst("2026-12-20T18:00:00"));
		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "다음 구간 피카츄")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.me.windowEndsAt").value("2026-12-20T21:00:00+09:00"));
	}

	@Test
	void 닉네임이_없는_계정은_409_NICKNAME_REQUIRED다() throws Exception {
		User fresh = userRepository.saveAndFlush(new User(Provider.GOOGLE, "fresh"));

		mockMvc.perform(write(fresh, 25, body(UUID.randomUUID().toString(), "안녕")))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("NICKNAME_REQUIRED"));
	}

	@Test
	void 입력이_잘못되면_400이다() throws Exception {
		mockMvc.perform(write(sky, 25, body("not-a-uuid", "안녕")))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fields.requestId").exists());
		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "가".repeat(501))))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fields.content").value("1~500자로 입력해 주세요."));
		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), " \r\n ")))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fields.content").exists());
		mockMvc.perform(write(sky, 25, """
				{"requestId":"%s","content":"안녕"}
				""".formatted(UUID.randomUUID())))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fields.ballId").value("필수 항목이에요."));
	}

	@Test
	void 내용_500자는_된다() throws Exception {
		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "🎄".repeat(500))))
			.andExpect(status().isCreated());
	}

	@Test
	void 없는_도감_번호와_없는_볼은_404다() throws Exception {
		mockMvc.perform(write(sky, 9999, body(UUID.randomUUID().toString(), "안녕")))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("POKEMON_NOT_FOUND"));
		mockMvc.perform(write(sky, 25, """
				{"requestId":"%s","content":"안녕","ballId":999}
				""".formatted(UUID.randomUUID())))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("BALL_NOT_FOUND"));
	}

	@Test
	void 읽기_전용_시각부터는_403_LETTERS_CLOSED다() throws Exception {
		now(kst("2027-01-31T00:00:00"));

		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "늦은 편지")))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("LETTERS_CLOSED"));
	}

	@Test
	void 로그인하지_않으면_401_CSRF가_없으면_403이다() throws Exception {
		String body = body(UUID.randomUUID().toString(), "안녕");
		mockMvc.perform(post("/api/v1/pokemon-trees/{dexNo}/letters", 25).with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content(body)).andExpect(status().isUnauthorized());
		mockMvc.perform(post("/api/v1/pokemon-trees/{dexNo}/letters", 25).with(loginAs(sky))
			.contentType(MediaType.APPLICATION_JSON)
			.content(body)).andExpect(status().isForbidden());

		assertThat(letterRepository.count()).isZero();
	}

	@Test
	void 탈퇴_유예_중인_계정의_남은_세션은_401이다() throws Exception {
		sky.requestWithdrawal(NOW);
		userRepository.saveAndFlush(sky);

		mockMvc.perform(write(sky, 25, body(UUID.randomUUID().toString(), "안녕")))
			.andExpect(status().isUnauthorized());
	}

	private PublicLetter letter(int dexNo, Instant createdAt) {
		return letterRepository
			.saveAndFlush(new PublicLetter(sky, dexNo, "편지", ball, UUID.randomUUID().toString(), createdAt));
	}

	private void hide(PublicLetter letter) {
		entityManager.createNativeQuery("UPDATE public_letters SET hidden = TRUE WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
	}

	private MockHttpServletRequestBuilder write(User user, int dexNo, String body) {
		return post("/api/v1/pokemon-trees/{dexNo}/letters", dexNo).with(loginAs(user))
			.with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	private static String body(String requestId, String content) {
		return """
				{"requestId":"%s","content":"%s","ballId":4}
				""".formatted(requestId, content.replace("\r", "\\r").replace("\n", "\\n"));
	}

	private static long id(String json) {
		return Long.parseLong(json.replaceAll(".*\"letterId\":(\\d+).*", "$1"));
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(KST);
	}

	private static Instant kst(String localDateTime) {
		return LocalDateTime.parse(localDateTime).atZone(KST).toInstant();
	}

	static RequestPostProcessor loginAs(User user) {
		OAuth2LoginUser principal = new OAuth2LoginUser(user.getId(), user.getProvider());
		Authentication token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(),
				user.getProvider().name().toLowerCase());
		return authentication(token);
	}

}
