package com.pokeletter.message;

import static org.hamcrest.Matchers.contains;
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
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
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

/** 받은 포켓몬 모아보기 (F-CHR-03, POL-CHR-05, 12). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CollectionApiTests {

	/** 2026-12-24T23:59:59+09:00 */
	private static final Instant BEFORE_REVEAL = Instant.parse("2026-12-24T14:59:59Z");

	/** 2026-12-25T00:00:00+09:00 */
	private static final Instant REVEAL = Instant.parse("2026-12-24T15:00:00Z");

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	EntityManager entityManager;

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

	private PackCharacter eevee;

	private Ball ball;

	@BeforeEach
	void 트리를_만들고_공개_후로_시각을_고정한다() {
		now(REVEAL);
		owner = userRepository.save(new User(Provider.KAKAO, "owner"));
		owner.assignNickname("지우");
		tree = treeRepository.saveAndFlush(new Tree("aB3dE5fG7h", owner));
		pikachu = characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 2500));
		eevee = characterRepository.save(new PackCharacter(13300, "pokemon", 133, "base", "이브이",
				"https://raw/sprites/pokemon/133.png", (short) 1, "normal", null, 13300));
		ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
	}

	@Test
	void 같은_포켓몬과_이로치_여부로_묶어_도감_순서로_준다() throws Exception {
		add(tree, "웅이", eevee, false, "2026-12-20 10:00:00");
		add(tree, "이슬", pikachu, false, "2026-12-21 09:00:00");
		add(tree, "로켓단", eevee, false, "2026-12-22 15:00:00");
		add(tree, "웅이", eevee, true, "2026-12-23 20:00:00");
		add(tree, "이슬", pikachu, false, "2026-12-24 23:00:00");

		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.distinctCount").value(3))
			.andExpect(jsonPath("$.items", hasSize(3)))
			// 피카츄(25)가 이브이(133)보다 먼저 받은 편지가 늦어도 앞이다
			.andExpect(jsonPath("$.items[0].character.characterId").value(2500))
			.andExpect(jsonPath("$.items[0].character.name").value("피카츄"))
			.andExpect(jsonPath("$.items[0].shiny").value(false))
			.andExpect(jsonPath("$.items[0].times").value(2))
			// 같은 닉네임도 합치지 않는다
			.andExpect(jsonPath("$.items[0].senders", contains("이슬", "이슬")))
			.andExpect(jsonPath("$.items[0].firstReceivedAt").value("2026-12-21T09:00:00+09:00"))
			.andExpect(jsonPath("$.items[1].character.characterId").value(13300))
			.andExpect(jsonPath("$.items[1].shiny").value(false))
			.andExpect(jsonPath("$.items[1].times").value(2))
			.andExpect(jsonPath("$.items[1].senders", contains("웅이", "로켓단")))
			.andExpect(jsonPath("$.items[1].firstReceivedAt").value("2026-12-20T10:00:00+09:00"))
			.andExpect(jsonPath("$.items[1].character.imageUrl").value("https://raw/sprites/pokemon/133.png"))
			// 이로치는 따로 묶고, 같은 포켓몬이면 일반 뒤에 온다
			.andExpect(jsonPath("$.items[2].character.characterId").value(13300))
			.andExpect(jsonPath("$.items[2].shiny").value(true))
			.andExpect(jsonPath("$.items[2].times").value(1))
			.andExpect(jsonPath("$.items[2].senders", contains("웅이")))
			.andExpect(jsonPath("$.items[2].character.imageUrl").value("https://raw/sprites/pokemon/shiny/133.png"));
	}

	@Test
	void 같은_시각이면_먼저_저장된_편지가_먼저다() throws Exception {
		add(tree, "웅이", pikachu, false, "2026-12-24 12:00:00");
		add(tree, "이슬", pikachu, false, "2026-12-24 12:00:00");

		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(jsonPath("$.items[0].senders", contains("웅이", "이슬")));
	}

	@Test
	void 받은_편지가_없으면_빈_목록이다() throws Exception {
		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.items", hasSize(0)))
			.andExpect(jsonPath("$.distinctCount").value(0));
	}

	@Test
	void 다른_트리의_편지는_세지_않는다() throws Exception {
		User other = userRepository.save(new User(Provider.KAKAO, "other"));
		other.assignNickname("웅이");
		Tree otherTree = treeRepository.saveAndFlush(new Tree("Zx9Yw8Vu7t", other));
		add(otherTree, "이슬", pikachu, false, "2026-12-20 10:00:00");
		add(tree, "로켓단", eevee, false, "2026-12-21 10:00:00");

		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(jsonPath("$.distinctCount").value(1))
			.andExpect(jsonPath("$.items[0].character.characterId").value(13300));
	}

	@Test
	void 공개_1초_전에는_트리_주인도_403_NOT_REVEALED다() throws Exception {
		add(tree, "이슬", pikachu, false, "2026-12-20 10:00:00");
		now(BEFORE_REVEAL);

		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(owner)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"))
			.andExpect(jsonPath("$.items").doesNotExist());
	}

	@Test
	void 트리_주인이_아니면_공개_전후_모두_403_FORBIDDEN이다() throws Exception {
		User visitor = userRepository.save(new User(Provider.GOOGLE, "visitor"));

		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(visitor)))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));

		now(BEFORE_REVEAL);
		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()).with(loginAs(visitor)))
			.andExpect(jsonPath("$.code").value("FORBIDDEN"));
	}

	@Test
	void 로그인하지_않으면_401이다() throws Exception {
		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", tree.getPublicId()))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
	}

	@Test
	void 없는_트리는_404_TREE_NOT_FOUND다() throws Exception {
		mockMvc.perform(get("/api/v1/trees/{treeId}/collection", "zzzzzzzzzz").with(loginAs(owner)))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
	}

	private void add(Tree target, String nickname, PackCharacter character, boolean shiny, String createdAt) {
		Message message = messageRepository.saveAndFlush(
				new Message(target, UUID.randomUUID().toString(), nickname, "내용", character, shiny, ball));
		jdbc.update("update messages set created_at = ? where id = ?", createdAt, message.getId());
		// SQL로 바꾼 시각을 다시 읽도록 영속성 컨텍스트를 비운다
		entityManager.clear();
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
