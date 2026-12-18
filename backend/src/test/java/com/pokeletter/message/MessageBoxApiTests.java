package com.pokeletter.message;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/** 트리 주인의 메시지 열어 보기·삭제 (POL-RVL, POL-MSG-06). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MessageBoxApiTests {

	/** 2026-12-24T23:59:59+09:00 */
	private static final Instant BEFORE_REVEAL = Instant.parse("2026-12-24T14:59:59Z");

	/** 2026-12-25T00:00:00+09:00 */
	private static final Instant REVEAL = Instant.parse("2026-12-24T15:00:00Z");

	@Autowired
	JdbcTemplate jdbc;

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

	private User owner;

	private Tree tree;

	private PackCharacter pikachu;

	private Ball ball;

	@BeforeEach
	void 트리를_만들고_공개_후로_시각을_고정한다() {
		now(REVEAL);
		owner = userRepository.save(new User(Provider.KAKAO, "owner"));
		owner.assignNickname("지우");
		tree = treeRepository.saveAndFlush(new Tree("aB3dE5fG7h", owner));
		pikachu = characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
	}

	// --- 열어 보기

	@Test
	void 트리_주인은_공개_후에_내용과_포켓몬을_최신순으로_본다() throws Exception {
		add(tree, "웅이", "새해 복 많이", false);
		Message latest = add(tree, "이슬", "메리 크리스마스!", true);

		mockMvc.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.messages", hasSize(2)))
			.andExpect(jsonPath("$.messages[0].messageId").value(latest.getId()))
			.andExpect(jsonPath("$.messages[0].nickname").value("이슬"))
			.andExpect(jsonPath("$.messages[0].content").value("메리 크리스마스!"))
			.andExpect(jsonPath("$.messages[0].shiny").value(true))
			.andExpect(jsonPath("$.messages[0].character.characterId").value(2500))
			.andExpect(jsonPath("$.messages[0].character.name").value("피카츄"))
			.andExpect(jsonPath("$.messages[0].character.imageUrl").value("https://raw/sprites/pokemon/shiny/25.png"))
			.andExpect(jsonPath("$.messages[0].ball.ballId").value(4))
			.andExpect(jsonPath("$.messages[0].ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.messages[0].createdAt").value(containsString("+09:00")))
			.andExpect(jsonPath("$.messages[1].nickname").value("웅이"))
			.andExpect(jsonPath("$.messages[1].character.imageUrl").value("https://raw/sprites/pokemon/25.png"))
			.andExpect(jsonPath("$.page.number").value(0))
			.andExpect(jsonPath("$.page.size").value(20))
			.andExpect(jsonPath("$.page.totalPages").value(1));
	}

	@Test
	void 페이지_크기를_정해_넘겨_본다() throws Exception {
		for (int i = 0; i < 5; i++) {
			add(tree, "작성자" + i, "내용", false);
		}

		jdbc.update("update messages set created_at = ? where tree_id = ?", "2026-12-24 12:00:00", tree.getId());

		mockMvc
			.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).param("page", "2")
				.param("size", "2")
				.with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.messages", hasSize(1)))
			.andExpect(jsonPath("$.messages[0].nickname").value("작성자0"))
			.andExpect(jsonPath("$.page.totalPages").value(3));
	}

	@Test
	void 페이지_크기는_1에서_50이다() throws Exception {
		mockMvc
			.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).param("size", "50")
				.with(loginAs(owner)))
			.andExpect(status().isOk());
		for (String size : List.of("0", "51")) {
			mockMvc
				.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).param("size", size)
					.with(loginAs(owner)))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
		}
	}

	@Test
	void 공개_1초_전에는_트리_주인도_403_NOT_REVEALED이고_내용이_없다() throws Exception {
		Message message = add(tree, "이슬", "비밀 내용", false);
		now(BEFORE_REVEAL);

		mockMvc.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"))
			.andExpect(content().string(not(containsString("비밀 내용"))))
			.andExpect(content().string(not(containsString("피카츄"))));
		mockMvc
			.perform(get("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(loginAs(owner)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"))
			.andExpect(content().string(not(containsString("비밀 내용"))));
	}

	@Test
	void 공개_시각_정각부터_열린다() throws Exception {
		Message message = add(tree, "이슬", "메리 크리스마스!", false);

		mockMvc
			.perform(get("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.messageId").value(message.getId()))
			.andExpect(jsonPath("$.content").value("메리 크리스마스!"))
			.andExpect(jsonPath("$.character.name").value("피카츄"))
			.andExpect(jsonPath("$.ball.ballId").value(4));
	}

	@Test
	void 트리_주인이_아니면_공개_후에도_403_FORBIDDEN이다() throws Exception {
		Message message = add(tree, "이슬", "비밀 내용", false);
		User visitor = userRepository.save(new User(Provider.KAKAO, "visitor"));

		mockMvc.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).with(loginAs(visitor)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("FORBIDDEN"))
			.andExpect(content().string(not(containsString("비밀 내용"))));
		mockMvc
			.perform(get("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(loginAs(visitor)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));
	}

	@Test
	void 공개_전에_주인이_아닌_사람은_NOT_REVEALED가_아니라_FORBIDDEN이다() throws Exception {
		now(BEFORE_REVEAL);
		User visitor = userRepository.save(new User(Provider.KAKAO, "visitor"));

		mockMvc.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()).with(loginAs(visitor)))
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));
	}

	@Test
	void 로그인하지_않으면_401이다() throws Exception {
		add(tree, "이슬", "비밀 내용", false);

		mockMvc.perform(get("/api/v1/trees/{treeId}/messages", tree.getPublicId()))
			.andExpect(status().isUnauthorized())
			.andExpect(content().string(not(containsString("비밀 내용"))));
	}

	@Test
	void 없는_트리는_404이고_다른_트리의_메시지는_404_MESSAGE_NOT_FOUND다() throws Exception {
		User other = userRepository.save(new User(Provider.KAKAO, "other"));
		other.assignNickname("웅이");
		Tree otherTree = treeRepository.saveAndFlush(new Tree("Zx9Yw8Vu7t", other));
		Message otherMessage = add(otherTree, "이슬", "다른 트리", false);

		mockMvc.perform(get("/api/v1/trees/{treeId}/messages", "zzzzzzzzzz").with(loginAs(owner)))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
		mockMvc
			.perform(get("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), otherMessage.getId())
				.with(loginAs(owner)))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("MESSAGE_NOT_FOUND"))
			.andExpect(content().string(not(containsString("다른 트리"))));
	}

	// --- 삭제

	@Test
	void 트리_주인은_공개_전에도_메시지를_영구_삭제한다() throws Exception {
		now(BEFORE_REVEAL);
		Message message = add(tree, "이슬", "내용", false);

		mockMvc
			.perform(delete("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(loginAs(owner))
				.with(csrf()))
			.andExpect(status().isNoContent());

		assertThat(messageRepository.findById(message.getId())).isEmpty();
	}

	@Test
	void 트리_주인이_아니면_삭제할_수_없다() throws Exception {
		Message message = add(tree, "이슬", "내용", false);
		User visitor = userRepository.save(new User(Provider.KAKAO, "visitor"));

		mockMvc
			.perform(delete("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(loginAs(visitor))
				.with(csrf()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));

		assertThat(messageRepository.findById(message.getId())).isPresent();
	}

	@Test
	void 삭제는_CSRF와_로그인이_필요하다() throws Exception {
		Message message = add(tree, "이슬", "내용", false);

		mockMvc
			.perform(delete("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(loginAs(owner)))
			.andExpect(status().isForbidden());
		mockMvc
			.perform(delete("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), message.getId())
				.with(csrf()))
			.andExpect(status().isUnauthorized());

		assertThat(messageRepository.findById(message.getId())).isPresent();
	}

	@Test
	void 다른_트리의_메시지는_내_트리_주소로_지울_수_없다() throws Exception {
		User other = userRepository.save(new User(Provider.KAKAO, "other"));
		other.assignNickname("웅이");
		Tree otherTree = treeRepository.saveAndFlush(new Tree("Zx9Yw8Vu7t", other));
		Message otherMessage = add(otherTree, "이슬", "내용", false);

		mockMvc
			.perform(delete("/api/v1/trees/{treeId}/messages/{messageId}", tree.getPublicId(), otherMessage.getId())
				.with(loginAs(owner))
				.with(csrf()))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("MESSAGE_NOT_FOUND"));

		assertThat(messageRepository.findById(otherMessage.getId())).isPresent();
	}

	private Message add(Tree target, String nickname, String content, boolean shiny) {
		return messageRepository
			.saveAndFlush(new Message(target, UUID.randomUUID().toString(), nickname, content, pikachu, shiny, ball));
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(ZoneId.of("Asia/Seoul"));
	}

	private static RequestPostProcessor loginAs(User user) {
		OAuth2LoginUser principal = new OAuth2LoginUser(user.getId(), user.getProvider());
		Authentication token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(),
				user.getProvider().name().toLowerCase());
		return authentication(token);
	}

}
