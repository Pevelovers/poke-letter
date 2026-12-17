package com.pokeletter.tree;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import com.pokeletter.filter.ProfanityFilter;
import com.pokeletter.message.Message;
import com.pokeletter.message.MessageRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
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

/** {@code POST /api/v1/trees}, {@code GET /api/v1/trees/{treeId}}, {@code GET /t/{treeId}}. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TreeApiTests {

	private static final Instant BEFORE_REVEAL = Instant.parse("2026-12-24T14:59:59Z");

	/** 2026-12-25T00:00:00+09:00 */
	private static final Instant REVEAL = Instant.parse("2026-12-24T15:00:00Z");

	@Autowired
	MockMvc mockMvc;

	@Autowired
	UserRepository userRepository;

	@Autowired
	TreeRepository treeRepository;

	@Autowired
	MessageRepository messageRepository;

	@Autowired
	PackCharacterRepository characterRepository;

	@Autowired
	BallRepository ballRepository;

	@MockitoBean
	Clock clock;

	@MockitoBean
	ProfanityFilter profanityFilter;

	@MockitoBean
	FeIndexHtml feIndexHtml;

	/** Vite가 만드는 FE index.html과 같은 모양 */
	private static final String FE_INDEX = """
			<!doctype html>
			<html lang="ko">
			  <head>
			    <meta charset="UTF-8" />
			    <title>poke-letter</title>
			    <script type="module" crossorigin src="/assets/index-abc123.js"></script>
			  </head>
			  <body>
			    <div id="root"></div>
			  </body>
			</html>
			""";

	@BeforeEach
	void 공개_전으로_시각을_고정한다() {
		now(BEFORE_REVEAL);
		given(feIndexHtml.get()).willReturn(FE_INDEX);
	}

	// --- POST /api/v1/trees

	@Test
	void 닉네임을_정하면_트리가_생기고_공유_링크를_돌려준다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(post("/api/v1/trees").with(loginAs(user)).with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"nickname\":\"  지우  \"}"))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.treeId").value(org.hamcrest.Matchers.matchesPattern("^[A-Za-z0-9]{10}$")))
			.andExpect(jsonPath("$.ownerNickname").value("지우"));

		Tree tree = treeRepository.findByOwnerId(user.getId()).orElseThrow();
		assertThat(userRepository.findById(user.getId()).orElseThrow().getNickname()).isEqualTo("지우");
		mockMvc.perform(get("/api/v1/me").with(loginAs(user)))
			.andExpect(jsonPath("$.tree.treeId").value(tree.getPublicId()));
	}

	@Test
	void 공유_링크는_요청_주소_기준이다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		String body = mockMvc.perform(createTree(user, "지우"))
			.andExpect(status().isCreated())
			.andReturn()
			.getResponse()
			.getContentAsString();

		String treeId = treeRepository.findByOwnerId(user.getId()).orElseThrow().getPublicId();
		assertThat(body).contains("\"shareUrl\":\"http://localhost/t/" + treeId + "\"");
	}

	@Test
	void 닉네임이_비었거나_10자를_넘으면_400이다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(createTree(user, "   "))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.fields.nickname").value("1~10자로 입력해 주세요."));
		mockMvc.perform(createTree(user, "가나다라마바사아자차카"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
		mockMvc.perform(post("/api/v1/trees").with(loginAs(user)).with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"));

		assertThat(treeRepository.existsByOwnerId(user.getId())).isFalse();
	}

	@Test
	void 닉네임은_10자까지_된다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(createTree(user, "가나다라마바사아자차")).andExpect(status().isCreated());
	}

	@Test
	void 부적절한_닉네임은_마스킹하지_않고_거절하며_감지된_단어를_알려주지_않는다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));
		given(profanityFilter.contains("나쁜말")).willReturn(true);

		mockMvc.perform(createTree(user, "나쁜말"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_NICKNAME"))
			.andExpect(jsonPath("$", not(hasKey("fields"))))
			.andExpect(content().string(not(containsString("나쁜말"))));

		assertThat(treeRepository.existsByOwnerId(user.getId())).isFalse();
		assertThat(userRepository.findById(user.getId()).orElseThrow().getNickname()).isNull();
	}

	@Test
	void 운영자_사칭_닉네임은_거절한다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(createTree(user, "포케레터 운영자"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_NICKNAME"))
			.andExpect(jsonPath("$", not(hasKey("fields"))));

		assertThat(treeRepository.existsByOwnerId(user.getId())).isFalse();
	}

	@Test
	void 글자_방향_문자를_끼워_넣은_사칭_닉네임도_지운_뒤_검사해_거절한다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(createTree(user, "운\u202E영\u2066자"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_NICKNAME"));

		assertThat(treeRepository.existsByOwnerId(user.getId())).isFalse();
	}

	@Test
	void 닉네임은_이모지도_1자로_센다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(createTree(user, "🎄".repeat(10))).andExpect(status().isCreated());
	}

	@Test
	void 이미_트리가_있으면_409이다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));
		mockMvc.perform(createTree(user, "지우")).andExpect(status().isCreated());

		mockMvc.perform(createTree(user, "지우"))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("TREE_ALREADY_EXISTS"));
	}

	@Test
	void 트리_만들기는_로그인과_CSRF가_필요하다() throws Exception {
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "1"));

		mockMvc.perform(post("/api/v1/trees").with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"nickname\":\"지우\"}"))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
		mockMvc.perform(post("/api/v1/trees").with(loginAs(user))
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"nickname\":\"지우\"}"))
			.andExpect(status().isForbidden());

		assertThat(treeRepository.existsByOwnerId(user.getId())).isFalse();
	}

	// --- GET /api/v1/trees/{treeId}

	@Test
	void 공개_전에는_누구나_트리를_보지만_포켓몬은_없다() throws Exception {
		Tree tree = treeOf("지우");
		Message message = addMessages(tree, 1).getFirst();

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.treeId").value(tree.getPublicId()))
			.andExpect(jsonPath("$.ownerNickname").value("지우"))
			.andExpect(jsonPath("$.isOwner").value(false))
			.andExpect(jsonPath("$.revealed").value(false))
			.andExpect(jsonPath("$.messageCount").value(1))
			.andExpect(jsonPath("$.full").value(false))
			.andExpect(jsonPath("$.decorations", hasSize(1)))
			.andExpect(jsonPath("$.decorations[0].messageId").value(message.getId()))
			.andExpect(jsonPath("$.decorations[0].nickname").value("작성자0"))
			.andExpect(jsonPath("$.decorations[0].ball.ballId").value(4))
			.andExpect(jsonPath("$.decorations[0].ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.decorations[0].shiny").value(false))
			.andExpect(jsonPath("$.decorations[0]", hasKey("character")))
			.andExpect(jsonPath("$.decorations[0].character").value(nullValue()))
			.andExpect(jsonPath("$.decorations[0].createdAt").value(containsString("+09:00")))
			.andExpect(jsonPath("$.companions", hasSize(0)))
			.andExpect(jsonPath("$.page.number").value(0))
			.andExpect(jsonPath("$.page.size").value(10))
			.andExpect(jsonPath("$.page.totalPages").value(1))
			.andExpect(content().string(not(containsString("내용"))))
			.andExpect(content().string(not(containsString("피카츄"))));
	}

	@Test
	void 공개_후에는_누구나_장식의_포켓몬을_보지만_내용은_없다() throws Exception {
		now(REVEAL);
		Tree tree = treeOf("지우");
		addMessages(tree, 1);

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.revealed").value(true))
			.andExpect(jsonPath("$.decorations[0].character.characterId").value(2500))
			.andExpect(jsonPath("$.decorations[0].character.name").value("피카츄"))
			.andExpect(jsonPath("$.decorations[0].character.imageUrl").value("https://img/pokemon/25.png"))
			.andExpect(content().string(not(containsString("내용"))));
	}

	@Test
	void 이로치_장식은_공개_전에도_shiny이고_공개_후에는_이로치_이미지다() throws Exception {
		Tree tree = treeOf("지우");
		PackCharacter pikachu = characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		Ball ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		messageRepository
			.saveAndFlush(new Message(tree, UUID.randomUUID().toString(), "웅이", "내용", pikachu, true, ball));

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(jsonPath("$.decorations[0].shiny").value(true))
			.andExpect(jsonPath("$.decorations[0].character").value(nullValue()));

		now(REVEAL);
		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(jsonPath("$.decorations[0].shiny").value(true))
			.andExpect(jsonPath("$.decorations[0].character.imageUrl").value("https://raw/sprites/pokemon/shiny/25.png"));
	}

	@Test
	void 트리_주인이_보면_isOwner가_true다() throws Exception {
		Tree tree = treeOf("지우");
		User other = userRepository.saveAndFlush(new User(Provider.GOOGLE, "other"));

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()).with(loginAs(tree.getOwner())))
			.andExpect(jsonPath("$.isOwner").value(true));
		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()).with(loginAs(other)))
			.andExpect(jsonPath("$.isOwner").value(false));
	}

	@Test
	void 장식은_오래된_순으로_10개씩_넘겨_본다() throws Exception {
		Tree tree = treeOf("지우");
		List<Message> messages = addMessages(tree, 11);

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(jsonPath("$.decorations", hasSize(10)))
			.andExpect(jsonPath("$.decorations[0].messageId").value(messages.getFirst().getId()))
			.andExpect(jsonPath("$.messageCount").value(11))
			.andExpect(jsonPath("$.page.totalPages").value(2));
		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()).param("page", "1"))
			.andExpect(jsonPath("$.decorations[*].messageId").value(contains(messages.getLast().getId().intValue())))
			.andExpect(jsonPath("$.page.number").value(1));
	}

	@Test
	void 메시지가_200개면_full이다() throws Exception {
		Tree tree = treeOf("지우");
		addMessages(tree, Tree.MAX_MESSAGES);

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(jsonPath("$.messageCount").value(200))
			.andExpect(jsonPath("$.full").value(true));
	}

	@Test
	void 없는_트리는_404다() throws Exception {
		mockMvc.perform(get("/api/v1/trees/{treeId}", "zzzzzzzzzz"))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
	}

	@Test
	void 음수_페이지는_400이다() throws Exception {
		Tree tree = treeOf("지우");

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()).param("page", "-1"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
	}

	// --- GET /t/{treeId}

	@Test
	void 공유_링크는_닉네임을_이스케이프한_OG_메타_태그를_돌려준다() throws Exception {
		Tree tree = treeOf("<b>\"&'</b>");

		String html = mockMvc.perform(get("/t/{treeId}", tree.getPublicId()))
			.andExpect(status().isOk())
			.andExpect(header().string("Content-Type", containsString("text/html")))
			.andReturn()
			.getResponse()
			.getContentAsString();

		assertThat(html)
			.contains("<meta property=\"og:title\" content=\"&lt;b&gt;&quot;&amp;&#39;&lt;/b&gt;의 트리에 마음을 남겨주세요\" />")
			.contains("<meta property=\"og:description\" content=\"PokéLetter — 키우미집에서 맞이하는 크리스마스\" />")
			.contains("<meta property=\"og:image\" content=\"http://localhost/art-temp/og-image.jpg\" />")
			.doesNotContain("<b>");
	}

	@Test
	void 공유_링크는_FE_index_html에_메타_태그를_끼워_SPA가_그대로_뜬다() throws Exception {
		Tree tree = treeOf("지우");

		String html = mockMvc.perform(get("/t/{treeId}", tree.getPublicId()))
			.andReturn()
			.getResponse()
			.getContentAsString();

		assertThat(html).contains("<title>지우의 트리에 마음을 남겨주세요</title>")
			.doesNotContain("<title>poke-letter</title>")
			.contains("<script type=\"module\" crossorigin src=\"/assets/index-abc123.js\"></script>")
			.contains("<div id=\"root\"></div>");
		assertThat(html.indexOf("og:title")).isLessThan(html.indexOf("</head>"));
	}

	@Test
	void 없는_트리의_공유_링크는_공통_메타_태그를_돌려준다() throws Exception {
		mockMvc.perform(get("/t/{treeId}", "zzzzzzzzzz"))
			.andExpect(status().isOk())
			.andExpect(content().string(containsString(
					"<meta property=\"og:title\" content=\"PokéLetter — 키우미집에서 맞이하는 크리스마스\" />")));
	}

	@org.junit.jupiter.params.ParameterizedTest
	@org.junit.jupiter.params.provider.ValueSource(ints = { 0, 1, 10, 11, 199, 200 })
	void 비공개_방문자에게는_한도와_볼만_보인다(int count) throws Exception {
		Tree tree = treeOf("지우");
		addMessages(tree, count);
		String path = "/api/v1/trees/" + tree.getPublicId();
		User visitor = userRepository.saveAndFlush(new User(Provider.KAKAO, "visitor"));
		mockMvc.perform(get(path)).andExpect(jsonPath("$.hideMessageCount").value(false));
		mockMvc.perform(patch(path + "/settings").with(loginAs(tree.getOwner())).with(csrf())
			.contentType(MediaType.APPLICATION_JSON).content("{\"hideMessageCount\":true}"))
			.andExpect(status().isOk()).andExpect(jsonPath("$.hideMessageCount").value(true));

		for (Instant time : List.of(BEFORE_REVEAL, REVEAL)) {
			now(time);
			for (var request : List.of(get(path), get(path + "?page=999").with(loginAs(visitor)))) {
				mockMvc.perform(request).andExpect(status().isOk())
					.andExpect(jsonPath("$.full").value(count == 200))
					.andExpect(jsonPath("$.hideMessageCount").value(true))
					.andExpect(jsonPath("$.messageCount").doesNotHaveJsonPath())
					.andExpect(jsonPath("$.page").doesNotHaveJsonPath())
					.andExpect(jsonPath("$.replies").doesNotHaveJsonPath())
					.andExpect(jsonPath("$.decorations", hasSize(10)))
					.andExpect(jsonPath("$.decorations[*].ball.ballId", hasSize(10)))
					.andExpect(jsonPath("$.decorations", org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.aMapWithSize(1))));
			}
			mockMvc.perform(get(path).with(loginAs(tree.getOwner())))
				.andExpect(jsonPath("$.messageCount").value(count))
				.andExpect(jsonPath("$.decorations", hasSize(Math.min(count, 10))))
				.andExpect(jsonPath("$.page.totalPages").exists()).andExpect(jsonPath("$.replies").isArray());
		}
		mockMvc.perform(patch(path + "/settings").with(loginAs(tree.getOwner())).with(csrf())
			.contentType(MediaType.APPLICATION_JSON).content("{\"hideMessageCount\":false}")).andExpect(status().isOk());
		mockMvc.perform(get(path)).andExpect(jsonPath("$.messageCount").value(count));
	}

	@Test
	void 비공개_설정은_주인과_CSRF와_불리언이_필요하다() throws Exception {
		Tree tree = treeOf("지우");
		String path = "/api/v1/trees/" + tree.getPublicId() + "/settings";
		User other = userRepository.saveAndFlush(new User(Provider.KAKAO, "other"));
		String body = "{\"hideMessageCount\":true}";
		mockMvc.perform(patch(path).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isUnauthorized());
		mockMvc.perform(patch(path).with(loginAs(other)).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isForbidden());
		mockMvc.perform(patch(path).with(loginAs(tree.getOwner())).contentType(MediaType.APPLICATION_JSON).content(body))
			.andExpect(status().isForbidden());
		for (String invalid : List.of("{}", "{\"hideMessageCount\":null}", "{\"hideMessageCount\":\"true\"}", "{\"hideMessageCount\":1}")) {
			mockMvc.perform(patch(path).with(loginAs(tree.getOwner())).with(csrf())
				.contentType(MediaType.APPLICATION_JSON).content(invalid)).andExpect(status().isBadRequest());
		}
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(ZoneId.of("Asia/Seoul"));
	}

	private Tree treeOf(String nickname) {
		User user = new User(Provider.KAKAO, "owner-" + nickname);
		user.assignNickname(nickname);
		userRepository.save(user);
		return treeRepository.saveAndFlush(new Tree("aB3dE5fG7h", user));
	}

	private List<Message> addMessages(Tree tree, int count) {
		PackCharacter pikachu = characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://img/pokemon/25.png", (short) 1, "electric", null, 1));
		Ball ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		List<Message> messages = new ArrayList<>();
		for (int i = 0; i < count; i++) {
			messages.add(new Message(tree, UUID.randomUUID().toString(), "작성자" + i, "내용", pikachu, false, ball));
		}
		// 같은 시각에 저장돼도 id 순으로 정렬된다
		return messageRepository.saveAllAndFlush(messages);
	}

	private static org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder createTree(User user,
			String nickname) {
		return post("/api/v1/trees").with(loginAs(user))
			.with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"nickname\":\"" + nickname + "\"}");
	}

	static RequestPostProcessor loginAs(User user) {
		OAuth2LoginUser principal = new OAuth2LoginUser(user.getId(), user.getProvider());
		Authentication token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(),
				user.getProvider().name().toLowerCase());
		return authentication(token);
	}

}
