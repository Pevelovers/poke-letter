package com.pokeletter.publicletter;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/** 포켓몬 공용 트리 목록·보기·편지 열기 (명세 6장, #106). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PokemonTreeApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	/** 2026-12-20T15:00+09:00, 공개 전 */
	private static final Instant BEFORE_REVEAL = kst("2026-12-20T15:00:00");

	/** 2026-12-25T00:00+09:00 */
	private static final Instant REVEAL = kst("2026-12-25T00:00:00");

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
		now(BEFORE_REVEAL);
		characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		characterRepository.save(new PackCharacter(2601, "pokemon", 26, "alola", "라이츄",
				"https://raw/sprites/pokemon/10100.png", (short) 7, "electric", "psychic", 3));
		characterRepository.save(new PackCharacter(2600, "pokemon", 26, "base", "라이츄",
				"https://raw/sprites/pokemon/26.png", (short) 1, "electric", null, 2));
		characterRepository.save(new PackCharacter(38500, "pokemon", 385, "base", "지라치",
				"https://raw/sprites/pokemon/385.png", (short) 3, "steel", "psychic", 4));
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		sky = user("sky", "하늘");
		dew = user("dew", "이슬");
	}

	// --- 목록

	@Test
	void 목록은_보이는_편지가_있는_포켓몬을_편지_수_많은_순으로_준다() throws Exception {
		letter(sky, 25, "피카츄 안녕", kst("2026-12-19T10:00:00"));
		letter(dew, 25, "피카츄 반가워", kst("2026-12-19T11:00:00"));
		letter(sky, 385, "지라치 안녕", kst("2026-12-19T12:00:00"));
		hide(letter(dew, 385, "숨긴 편지", kst("2026-12-19T13:00:00")));
		User leaving = user("leaving", "떠남");
		letter(leaving, 26, "탈퇴 유예 중", kst("2026-12-19T14:00:00"));
		leaving.requestWithdrawal(BEFORE_REVEAL);
		entityManager.flush();

		mockMvc.perform(get("/api/v1/pokemon-trees"))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "max-age=60, public"))
			.andExpect(jsonPath("$.trees", hasSize(2)))
			.andExpect(jsonPath("$.trees[0].dexNo").value(25))
			.andExpect(jsonPath("$.trees[0].letterCount").value(2))
			.andExpect(jsonPath("$.trees[1].dexNo").value(385))
			.andExpect(jsonPath("$.trees[1].letterCount").value(1));
	}

	// --- 트리 보기

	@Test
	void 비로그인은_최근_편지부터_보고_me가_없다() throws Exception {
		PublicLetter older = letter(sky, 25, "먼저", kst("2026-12-19T10:00:00"));
		PublicLetter newer = letter(dew, 25, "나중", kst("2026-12-19T21:14:00"));

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.pokemon.dexNo").value(25))
			.andExpect(jsonPath("$.pokemon.name").value("피카츄"))
			.andExpect(jsonPath("$.pokemon.imageUrl").value("https://raw/sprites/pokemon/25.png"))
			.andExpect(jsonPath("$.pokemon.shinyImageUrl").value("https://raw/sprites/pokemon/shiny/25.png"))
			.andExpect(jsonPath("$.revealed").value(false))
			.andExpect(jsonPath("$.acceptingLetters").value(true))
			.andExpect(jsonPath("$.letterCount").value(2))
			.andExpect(jsonPath("$.decorations[0].letterId").value(newer.getId()))
			.andExpect(jsonPath("$.decorations[0].nickname").value("이슬"))
			.andExpect(jsonPath("$.decorations[0].ball.ballId").value(4))
			.andExpect(jsonPath("$.decorations[0].ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.decorations[0].mine").value(false))
			.andExpect(jsonPath("$.decorations[0].createdAt").value("2026-12-19T21:14:00+09:00"))
			.andExpect(jsonPath("$.decorations[0].content").doesNotExist())
			.andExpect(jsonPath("$.decorations[1].letterId").value(older.getId()))
			.andExpect(jsonPath("$.me").doesNotExist())
			.andExpect(jsonPath("$.page.number").value(0))
			.andExpect(jsonPath("$.page.size").value(10))
			.andExpect(jsonPath("$.page.totalPages").value(1));
	}

	@Test
	void 같은_시각이면_나중에_저장한_편지가_먼저다() throws Exception {
		Instant same = kst("2026-12-19T10:00:00");
		PublicLetter first = letter(sky, 25, "1", same);
		PublicLetter second = letter(dew, 25, "2", same);

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25))
			.andExpect(jsonPath("$.decorations[0].letterId").value(second.getId()))
			.andExpect(jsonPath("$.decorations[1].letterId").value(first.getId()));
	}

	@Test
	void 장식은_10개씩_넘겨_본다() throws Exception {
		for (int i = 0; i < 12; i++) {
			letter(i % 2 == 0 ? sky : dew, 25, "편지" + i, kst("2026-12-19T10:00:00").plusSeconds(i));
		}

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25).param("page", "1"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.letterCount").value(12))
			.andExpect(jsonPath("$.decorations", hasSize(2)))
			.andExpect(jsonPath("$.page.number").value(1))
			.andExpect(jsonPath("$.page.totalPages").value(2));
	}

	@Test
	void 숨긴_편지와_탈퇴_유예_중인_작성자의_편지는_장식과_편지_수에_없다() throws Exception {
		hide(letter(sky, 25, "숨김", kst("2026-12-19T10:00:00")));
		letter(dew, 25, "보임", kst("2026-12-19T11:00:00"));
		User leaving = user("leaving", "떠남");
		letter(leaving, 25, "유예 중", kst("2026-12-19T12:00:00"));
		leaving.requestWithdrawal(BEFORE_REVEAL);
		entityManager.flush();

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25))
			.andExpect(jsonPath("$.letterCount").value(1))
			.andExpect(jsonPath("$.decorations", hasSize(1)))
			.andExpect(jsonPath("$.decorations[0].nickname").value("이슬"));
	}

	@Test
	void 트리_대표_포켓몬은_리전폼이_아니라_기본_폼이다() throws Exception {
		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 26))
			.andExpect(jsonPath("$.pokemon.imageUrl").value("https://raw/sprites/pokemon/26.png"));
	}

	@Test
	void 편지가_없는_포켓몬도_빈_트리로_200이다() throws Exception {
		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 385))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pokemon.name").value("지라치"))
			.andExpect(jsonPath("$.letterCount").value(0))
			.andExpect(jsonPath("$.decorations", hasSize(0)))
			.andExpect(jsonPath("$.page.totalPages").value(0));
	}

	@Test
	void 없는_도감_번호는_404다() throws Exception {
		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 9999))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("POKEMON_NOT_FOUND"));
	}

	@Test
	void 음수_페이지는_400이다() throws Exception {
		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25).param("page", "-1"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
	}

	@Test
	void 읽기_전용_시각부터는_편지를_받지_않는다고_알린다() throws Exception {
		now(kst("2027-01-31T00:00:00"));

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25))
			.andExpect(jsonPath("$.revealed").value(true))
			.andExpect(jsonPath("$.acceptingLetters").value(false));
	}

	// --- 로그인했을 때 me

	@Test
	void 로그인하면_내_편지_표시와_오늘_한도를_준다() throws Exception {
		now(kst("2026-12-20T17:00:00"));
		// 지금 17:00의 구간은 15:00~18:00이다. 지난 구간(14:59:59)은 세지 않는다
		letter(sky, 385, "지난 구간", kst("2026-12-20T14:59:59"));
		PublicLetter mine = letter(sky, 25, "이번 구간 피카츄", kst("2026-12-20T15:00:00"));
		// 숨긴 편지도 보낸 횟수로 센다
		hide(letter(sky, 26, "이번 구간 라이츄", kst("2026-12-20T15:30:00")));
		letter(dew, 25, "이슬 편지", kst("2026-12-20T16:00:00"));

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25).with(loginAs(sky)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.decorations[1].letterId").value(mine.getId()))
			.andExpect(jsonPath("$.decorations[1].mine").value(true))
			.andExpect(jsonPath("$.decorations[1].locked").value(false))
			.andExpect(jsonPath("$.decorations[0].locked").value(true))
			.andExpect(jsonPath("$.decorations[0].mine").value(false))
			.andExpect(jsonPath("$.me.limit").value(3))
			.andExpect(jsonPath("$.me.sentInWindow").value(2))
			.andExpect(jsonPath("$.me.sentToThisPokemonInWindow").value(true))
			.andExpect(jsonPath("$.me.windowEndsAt").value("2026-12-20T18:00:00+09:00"))
			.andExpect(jsonPath("$.me.replyReserved").value(true))
			.andExpect(jsonPath("$.me.nicknameRequired").value(false));
		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 385).with(loginAs(sky)))
			.andExpect(jsonPath("$.me.sentToThisPokemonInWindow").value(false))
			.andExpect(jsonPath("$.me.replyReserved").value(true));
		// 라이츄에게 보낸 편지는 숨겨져 답장이 예약되지 않는다
		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 26).with(loginAs(sky)))
			.andExpect(jsonPath("$.me.sentToThisPokemonInWindow").value(true))
			.andExpect(jsonPath("$.me.replyReserved").value(false));
	}

	@Test
	void 닉네임이_없는_계정은_닉네임이_필요하다고_알린다() throws Exception {
		User fresh = userRepository.saveAndFlush(new User(Provider.GOOGLE, "fresh"));

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}", 25).with(loginAs(fresh)))
			.andExpect(jsonPath("$.me.sentInWindow").value(0))
			.andExpect(jsonPath("$.me.sentToThisPokemonInWindow").value(false))
			.andExpect(jsonPath("$.me.replyReserved").value(false))
			.andExpect(jsonPath("$.me.nicknameRequired").value(true));
	}

	// --- 편지 열기

	@Test
	void 공개_전에는_편지를_열_수_없다() throws Exception {
		PublicLetter letter = letter(sky, 25, "비밀", kst("2026-12-19T10:00:00"));

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}/letters/{letterId}", 25, letter.getId()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"));
	}

	@Test
	void 공개를_선택한_편지는_공개_후에_누구나_연다() throws Exception {
		savePrivacy(false);
		PublicLetter letter = letter(sky, 25, "피카츄 메리 크리스마스!", kst("2026-12-19T21:14:00"));
		now(REVEAL);

		mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}/letters/{letterId}", 25, letter.getId()))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.letterId").value(letter.getId()))
			.andExpect(jsonPath("$.nickname").value("하늘"))
			.andExpect(jsonPath("$.content").value("피카츄 메리 크리스마스!"))
			.andExpect(jsonPath("$.ball.ballId").value(4))
			.andExpect(jsonPath("$.mine").value(false))
			.andExpect(jsonPath("$.createdAt").value(containsString("+09:00")));
		mockMvc
			.perform(get("/api/v1/pokemon-trees/{dexNo}/letters/{letterId}", 25, letter.getId()).with(loginAs(sky)))
			.andExpect(jsonPath("$.mine").value(true));
	}

	@Test
	void 숨긴_편지_탈퇴_유예_중인_작성자의_편지_다른_트리의_편지_없는_편지는_404다() throws Exception {
		PublicLetter hidden = hide(letter(sky, 25, "숨김", kst("2026-12-19T10:00:00")));
		User leaving = user("leaving", "떠남");
		PublicLetter leavingLetter = letter(leaving, 25, "유예 중", kst("2026-12-19T11:00:00"));
		leaving.requestWithdrawal(BEFORE_REVEAL);
		PublicLetter other = letter(dew, 385, "지라치에게", kst("2026-12-19T12:00:00"));
		entityManager.flush();
		now(REVEAL);

		for (long letterId : new long[] { hidden.getId(), leavingLetter.getId(), other.getId(), 999_999L }) {
			mockMvc.perform(get("/api/v1/pokemon-trees/{dexNo}/letters/{letterId}", 25, letterId))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));
		}
	}

	@Test
	void 미선택은_나만_보기이고_공개와_비공개_전환은_기존_편지에도_적용된다() throws Exception {
		PublicLetter letter = letter(sky, 25, "본문보호확인", BEFORE_REVEAL);
		String path = "/api/v1/pokemon-trees/25/letters/" + letter.getId();
		checkPrivacy(true, false);
		now(REVEAL.minusSeconds(1));
		mockMvc.perform(get(path).with(loginAs(sky)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"));
		mockMvc.perform(get("/api/v1/pokemon-trees/25/letters/999999"))
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"));

		now(REVEAL);
		assertPrivate(path);
		savePrivacy(true);
		checkPrivacy(true, true);
		now(kst("2027-02-01T00:00:00"));
		savePrivacy(false);
		checkPrivacy(false, true);
		mockMvc.perform(get("/api/v1/pokemon-trees/25"))
			.andExpect(jsonPath("$.decorations[0].locked").value(false))
			.andExpect(jsonPath("$.decorations[0].content").doesNotExist());
		mockMvc.perform(get(path)).andExpect(jsonPath("$.content").value("본문보호확인"));
		mockMvc.perform(get(path).with(loginAs(dew))).andExpect(jsonPath("$.content").value("본문보호확인"));
		savePrivacy(true);
		checkPrivacy(true, true);
		assertPrivate(path);
	}

	private void assertPrivate(String path) throws Exception {
		mockMvc.perform(get(path).with(loginAs(sky)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.content").value("본문보호확인"));
		for (var viewer : new RequestPostProcessor[] { request -> request, loginAs(dew) }) {
			mockMvc.perform(get("/api/v1/pokemon-trees/25").with(viewer))
				.andExpect(jsonPath("$.letterCount").value(1))
				.andExpect(jsonPath("$.decorations[0].nickname").value("하늘"))
				.andExpect(jsonPath("$.decorations[0].locked").value(true))
				.andExpect(content().string(not(containsString("본문보호확인"))));
			mockMvc.perform(get(path).with(viewer))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("LETTER_PRIVATE"))
				.andExpect(jsonPath("$.content").doesNotExist())
				.andExpect(content().string(not(containsString("본문보호확인"))));
		}
	}

	@Test
	void 설정은_불리언만_허용한다() throws Exception {
		for (String body : new String[] { "{}", "{\"pokemonLettersPrivate\":null}",
				"{\"pokemonLettersPrivate\":\"true\"}", "{\"pokemonLettersPrivate\":1}" }) {
			mockMvc.perform(patch("/api/v1/me/settings").with(loginAs(sky)).with(csrf())
				.contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
		}
		checkPrivacy(true, false);
	}

	@Test
	void 로그인과_CSRF가_필요하고_탈퇴_유예_중인_세션은_저장할_수_없다() throws Exception {
		String body = "{\"pokemonLettersPrivate\":false}";
		mockMvc.perform(patch("/api/v1/me/settings").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
		mockMvc.perform(patch("/api/v1/me/settings").with(loginAs(sky)).contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));
		sky.requestWithdrawal(BEFORE_REVEAL);
		entityManager.flush();
		entityManager.clear();
		mockMvc.perform(patch("/api/v1/me/settings").with(loginAs(sky)).with(csrf())
			.contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
	}

	private void savePrivacy(boolean value) throws Exception {
		mockMvc.perform(patch("/api/v1/me/settings").with(loginAs(sky)).with(csrf())
			.contentType(MediaType.APPLICATION_JSON).content("{\"pokemonLettersPrivate\":" + value + "}"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pokemonLettersPrivate").value(value));
		entityManager.flush();
		entityManager.clear();
	}

	private void checkPrivacy(boolean value, boolean asked) throws Exception {
		mockMvc.perform(get("/api/v1/me").with(loginAs(sky)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pokemonLettersPrivate").value(value))
			.andExpect(jsonPath("$.pokemonLettersAsked").value(asked));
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

	private static RequestPostProcessor loginAs(User user) {
		OAuth2LoginUser principal = new OAuth2LoginUser(user.getId(), user.getProvider());
		Authentication token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(),
				user.getProvider().name().toLowerCase());
		return authentication(token);
	}

}
