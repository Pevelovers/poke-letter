package com.pokeletter.publicletter;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.auth.OAuth2LoginUser;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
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

/** 포켓몬 답장: 내 트리의 답장 장식과 답장 열기 (명세 6장, #109). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReplyApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private static final Instant BEFORE_REVEAL = kst("2026-12-20T15:00:00");

	private static final Instant REVEAL = kst("2026-12-25T00:00:00");

	private static final String TREE_ID = "aB3dE5fG7h";

	private static final String OPEN_PATH = "/api/v1/trees/{treeId}/replies/{dexNo}/open";

	@Autowired
	MockMvc mockMvc;

	@Autowired
	UserRepository userRepository;

	@Autowired
	TreeRepository treeRepository;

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

	private User owner;

	private User visitor;

	private Ball greatBall;

	@BeforeEach
	void 포켓몬과_볼과_트리를_만든다() {
		now(BEFORE_REVEAL);
		characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		characterRepository.save(new PackCharacter(2600, "pokemon", 26, "base", "라이츄",
				"https://raw/sprites/pokemon/26.png", (short) 1, "electric", null, 2));
		characterRepository.save(new PackCharacter(38500, "pokemon", 385, "base", "지라치",
				"https://raw/sprites/pokemon/385.png", (short) 3, "steel", "psychic", 3));
		ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		greatBall = ballRepository.save(new Ball(3, "great-ball", "슈퍼볼", "https://img/items/great-ball.png", 2));
		owner = user("sky", "하늘");
		visitor = user("dew", "이슬");
		treeRepository.saveAndFlush(new Tree(TREE_ID, owner));
	}

	// --- 트리 보기의 replies

	@Test
	void 답장이_여러_개여도_방문자에게는_숨기고_주인에게만_보인다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		letter(owner, 25, kst("2026-12-21T10:00:00"));
		now(REVEAL);
		String path = "/api/v1/trees/" + TREE_ID;
		mockMvc.perform(get(path)).andExpect(jsonPath("$.replies").doesNotHaveJsonPath());
		mockMvc.perform(patch(path + "/settings").with(loginAs(owner)).with(csrf())
			.contentType("application/json").content("{\"hideMessageCount\":true}")).andExpect(status().isOk());
		mockMvc.perform(get(path).with(loginAs(visitor))).andExpect(jsonPath("$.replies").doesNotHaveJsonPath())
			.andExpect(jsonPath("$.decorations", hasSize(10)));
		mockMvc.perform(get(path).with(loginAs(owner))).andExpect(jsonPath("$.replies", hasSize(2)))
			.andExpect(jsonPath("$.messageCount").value(0));
	}

	@Test
	void 방문자_응답에는_replies가_없다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(REVEAL);

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.replies").doesNotExist());
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(visitor)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.isOwner").value(false))
			.andExpect(jsonPath("$.replies").doesNotExist());
	}

	@Test
	void 공개_전에는_트리_주인에게도_빈_배열이다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.replies", hasSize(0)));
	}

	@Test
	void 공개_후에는_편지를_보낸_포켓몬마다_답장_하나가_몬스터볼로_달린다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		letter(owner, 385, kst("2026-12-20T10:00:00"));
		letter(owner, 25, kst("2026-12-21T10:00:00"));
		letter(visitor, 26, kst("2026-12-19T09:00:00"));
		now(REVEAL);

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.replies", hasSize(2)))
			// repliedAt이 같으면 도감 번호 순
			.andExpect(jsonPath("$.replies[0].dexNo").value(25))
			.andExpect(jsonPath("$.replies[1].dexNo").value(385))
			.andExpect(jsonPath("$.replies[1].pokemon.dexNo").value(385))
			.andExpect(jsonPath("$.replies[1].pokemon.name").value("지라치"))
			.andExpect(jsonPath("$.replies[1].pokemon.imageUrl").value("https://raw/sprites/pokemon/385.png"))
			.andExpect(jsonPath("$.replies[1].pokemon.shinyImageUrl")
				.value("https://raw/sprites/pokemon/shiny/385.png"))
			// 편지는 슈퍼볼로 보냈어도 답장은 몬스터볼
			.andExpect(jsonPath("$.replies[1].ball.ballId").value(4))
			.andExpect(jsonPath("$.replies[1].ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.replies[1].ready").value(true))
			.andExpect(jsonPath("$.replies[1].opened").value(false))
			.andExpect(jsonPath("$.replies[1].repliedAt").value("2026-12-25T00:00:00+09:00"))
			// 답장은 친구 편지 수에 넣지 않는다
			.andExpect(jsonPath("$.messageCount").value(0));
	}

	@Test
	void 공개_후에_보낸_편지의_답장은_보낸_시각에_달리고_뒤에_온다() throws Exception {
		letter(owner, 25, kst("2026-12-25T09:30:00"));
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(kst("2026-12-25T10:00:00"));

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies", hasSize(2)))
			.andExpect(jsonPath("$.replies[0].dexNo").value(385))
			.andExpect(jsonPath("$.replies[0].repliedAt").value("2026-12-25T00:00:00+09:00"))
			.andExpect(jsonPath("$.replies[1].dexNo").value(25))
			.andExpect(jsonPath("$.replies[1].repliedAt").value("2026-12-25T09:30:00+09:00"));
	}

	@Test
	void 숨긴_편지는_답장을_만들지_않고_되돌리면_다시_생긴다() throws Exception {
		PublicLetter only = letter(owner, 385, kst("2026-12-19T10:00:00"));
		PublicLetter first = letter(owner, 25, kst("2026-12-25T01:00:00"));
		letter(owner, 25, kst("2026-12-25T02:00:00"));
		hidden(only, true);
		hidden(first, true);
		now(kst("2026-12-25T10:00:00"));

		// 피카츄는 남은 편지 중 가장 이른 편지 시각, 지라치는 답장이 없다
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies", hasSize(1)))
			.andExpect(jsonPath("$.replies[0].dexNo").value(25))
			.andExpect(jsonPath("$.replies[0].repliedAt").value("2026-12-25T02:00:00+09:00"));

		hidden(only, false);
		hidden(first, false);

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies", hasSize(2)))
			.andExpect(jsonPath("$.replies[0].dexNo").value(385))
			.andExpect(jsonPath("$.replies[1].dexNo").value(25))
			.andExpect(jsonPath("$.replies[1].repliedAt").value("2026-12-25T01:00:00+09:00"));
	}

	// --- 답장 열기

	@Test
	void 처음_열면_공통_문구를_주고_기록한다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(kst("2026-12-25T00:03:10"));

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.dexNo").value(385))
			.andExpect(jsonPath("$.pokemon.name").value("지라치"))
			.andExpect(jsonPath("$.text").value("하늘, 편지 고마워! 메리 크리스마스, 그리고 새해 복 많이 받아. — 지라치"))
			.andExpect(jsonPath("$.repliedAt").value("2026-12-25T00:00:00+09:00"))
			.andExpect(jsonPath("$.openedAt").value("2026-12-25T00:03:10+09:00"));

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies[0].opened").value(true));
	}

	@Test
	void 다시_열어도_같은_응답이고_처음_연_시각이다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(kst("2026-12-25T00:03:10"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isOk());
		entityManager.flush();
		entityManager.clear();
		now(kst("2026-12-26T12:00:00"));

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.openedAt").value("2026-12-25T00:03:10+09:00"));
	}

	@Test
	void 고유_답장이_있으면_그_문구를_쓰고_볼_때마다_현재_문구다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		insertReplyText(385, "{nickname}, 편지 고마워! 소원 하나를 꼭 이뤄 줄게. — {pokemon}");
		now(REVEAL);

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(jsonPath("$.text").value("하늘, 편지 고마워! 소원 하나를 꼭 이뤄 줄게. — 지라치"));

		entityManager.createNativeQuery("UPDATE reply_texts SET text = '{pokemon}가 {nickname}에게 새 인사' WHERE dex_no = 385")
			.executeUpdate();
		entityManager.clear();

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(jsonPath("$.text").value("지라치가 하늘에게 새 인사"));
	}

	@Test
	void 공개_전에는_열_수_없다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"));
	}

	@Test
	void 트리_주인이_아니면_403이다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(REVEAL);

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(visitor)).with(csrf()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));
	}

	@Test
	void 답장이_없거나_숨긴_편지뿐이면_404다() throws Exception {
		hidden(letter(owner, 385, kst("2026-12-19T10:00:00")), true);
		letter(visitor, 25, kst("2026-12-19T10:00:00"));
		now(REVEAL);

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("REPLY_NOT_FOUND"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("REPLY_NOT_FOUND"));
	}

	@Test
	void 없는_트리는_404다() throws Exception {
		now(REVEAL);

		mockMvc.perform(post(OPEN_PATH, "Zx9Yw8Vu7t", 385).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
	}

	@Test
	void 로그인과_CSRF가_필요하다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(REVEAL);

		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(csrf()))
			.andExpect(status().isUnauthorized());
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)))
			.andExpect(status().isForbidden());
	}

	@Test
	void 문구가_없는_답장은_열리지_않고_문구를_넣으면_바로_열린다() throws Exception {
		letter(owner, 25, BEFORE_REVEAL);
		letter(owner, 385, BEFORE_REVEAL);
		now(REVEAL);
		entityManager.createNativeQuery("DELETE FROM reply_texts WHERE dex_no IS NULL").executeUpdate();
		insertReplyText(385, "소원을 말해 줘");

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies[0].dexNo").value(25))
			.andExpect(jsonPath("$.replies[0].ready").value(false))
			.andExpect(jsonPath("$.replies[1].ready").value(true));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("REPLY_NOT_READY"))
			.andExpect(jsonPath("$.text").doesNotExist());
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies[0].opened").value(false))
			.andExpect(jsonPath("$.companions", hasSize(0)));

		insertReplyText(25, "피카!");
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies[0].ready").value(true));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.text").value("피카!"));
	}

	@Test
	void 이미_연_답장도_문구가_사라지면_열람_기록을_유지하고_409를_준다() throws Exception {
		letter(owner, 25, BEFORE_REVEAL);
		now(REVEAL);
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isOk());
		entityManager.createNativeQuery("DELETE FROM reply_texts WHERE dex_no IS NULL").executeUpdate();
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(owner)))
			.andExpect(jsonPath("$.replies[0].opened").value(true))
			.andExpect(jsonPath("$.replies[0].ready").value(false));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf()))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("REPLY_NOT_READY"));
	}

	// --- 트리 옆 포켓몬 (companions)

	@Test
	void 트리_주인이_연_답장의_포켓몬만_연_순서로_누구나_본다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		letter(owner, 25, kst("2026-12-20T10:00:00"));
		letter(owner, 26, kst("2026-12-21T10:00:00"));
		now(kst("2026-12-25T00:05:00"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf())).andExpect(status().isOk());
		now(kst("2026-12-25T00:10:00"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf())).andExpect(status().isOk());

		// 라이츄는 답장을 열지 않아 없다. 답장이 달린 순서가 아니라 연 순서다
		for (RequestPostProcessor viewer : new RequestPostProcessor[] { request -> request, loginAs(visitor),
				loginAs(owner) }) {
			mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(viewer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.companions", hasSize(2)))
				.andExpect(jsonPath("$.companions[0].dexNo").value(25))
				.andExpect(jsonPath("$.companions[0].pokemon.dexNo").value(25))
				.andExpect(jsonPath("$.companions[0].pokemon.name").value("피카츄"))
				.andExpect(jsonPath("$.companions[0].pokemon.imageUrl").value("https://raw/sprites/pokemon/25.png"))
				.andExpect(jsonPath("$.companions[0].pokemon.shinyImageUrl")
					.value("https://raw/sprites/pokemon/shiny/25.png"))
				.andExpect(jsonPath("$.companions[1].dexNo").value(385));
		}
	}

	@Test
	void 연_답장이_없으면_빈_배열이다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(REVEAL);

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.companions", hasSize(0)));
	}

	@Test
	void 편지가_숨겨져_답장이_사라지면_빠지고_되돌리면_다시_나온다() throws Exception {
		PublicLetter only = letter(owner, 385, kst("2026-12-19T10:00:00"));
		letter(owner, 25, kst("2026-12-20T10:00:00"));
		now(kst("2026-12-25T00:05:00"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf())).andExpect(status().isOk());
		now(kst("2026-12-25T00:10:00"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 25).with(loginAs(owner)).with(csrf())).andExpect(status().isOk());

		hidden(only, true);
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID))
			.andExpect(jsonPath("$.companions", hasSize(1)))
			.andExpect(jsonPath("$.companions[0].dexNo").value(25));

		hidden(only, false);
		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID))
			.andExpect(jsonPath("$.companions", hasSize(2)))
			.andExpect(jsonPath("$.companions[0].dexNo").value(385));
	}

	@Test
	void 편지_수를_비공개로_둔_트리도_방문자가_트리_옆_포켓몬을_본다() throws Exception {
		letter(owner, 385, kst("2026-12-19T10:00:00"));
		now(kst("2026-12-25T00:05:00"));
		mockMvc.perform(post(OPEN_PATH, TREE_ID, 385).with(loginAs(owner)).with(csrf())).andExpect(status().isOk());
		mockMvc.perform(patch("/api/v1/trees/" + TREE_ID + "/settings").with(loginAs(owner)).with(csrf())
			.contentType("application/json").content("{\"hideMessageCount\":true}")).andExpect(status().isOk());

		mockMvc.perform(get("/api/v1/trees/{treeId}", TREE_ID).with(loginAs(visitor)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.hideMessageCount").value(true))
			.andExpect(jsonPath("$.companions", hasSize(1)))
			.andExpect(jsonPath("$.companions[0].pokemon.name").value("지라치"));
	}

	private User user(String providerUserId, String nickname) {
		User user = new User(Provider.KAKAO, providerUserId);
		user.assignNickname(nickname);
		return userRepository.save(user);
	}

	/**
	 * 저장 시각은 원하는 시각으로 바꾼다. DB 칸은 KST 벽시계 시각이라 문자열로 넣는다. 날짜 타입으로 넣으면 JVM 시간대
	 * 기준으로 바뀌어 UTC인 CI에서 9시간 어긋난다.
	 */
	private PublicLetter letter(User author, int dexNo, Instant createdAt) {
		PublicLetter letter = letterRepository
			.saveAndFlush(new PublicLetter(author, dexNo, "편지", greatBall, UUID.randomUUID().toString()));
		entityManager.createNativeQuery("UPDATE public_letters SET created_at = CAST(:createdAt AS DATETIME(6)) WHERE id = :id")
			.setParameter("createdAt", LocalDateTime.ofInstant(createdAt, KST).toString())
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	/** 운영자가 SQL로 숨기거나 되돌리는 것과 같다 (POL-RPT). */
	private PublicLetter hidden(PublicLetter letter, boolean hidden) {
		entityManager.createNativeQuery("UPDATE public_letters SET hidden = :hidden WHERE id = :id")
			.setParameter("hidden", hidden)
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	private void insertReplyText(int dexNo, String text) {
		entityManager.createNativeQuery("INSERT INTO reply_texts (dex_no, text) VALUES (:dexNo, :text)")
			.setParameter("dexNo", dexNo)
			.setParameter("text", text)
			.executeUpdate();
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
