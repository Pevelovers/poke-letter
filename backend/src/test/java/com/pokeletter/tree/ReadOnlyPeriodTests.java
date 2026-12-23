package com.pokeletter.tree;

import static com.pokeletter.tree.TreeApiTests.loginAs;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.message.MessageRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/**
 * 1/31 읽기 전용 (POL-END-04, #150): 읽기 전용 시각부터 친구 편지와 트리 만들기를 막고, 트리 보기 응답의
 * {@code acceptingLetters}로 알린다. 포켓몬 편지는 {@code PublicLetterWriteApiTests}, 새 계정은 {@code SignupClosedTests}.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReadOnlyPeriodTests {

	/** 2027-01-30T23:59:59+09:00 */
	private static final Instant BEFORE_CLOSE = Instant.parse("2027-01-30T14:59:59Z");

	/** 2027-01-31T00:00:00+09:00 (기본 {@code letters-close-at}) */
	private static final Instant CLOSE = Instant.parse("2027-01-30T15:00:00Z");

	private static final int PIKACHU = 2500;

	private static final int POKE_BALL = 4;

	/** 테스트마다 다른 IP로 보내 메시지 횟수 제한(1분 5회)이 번지지 않게 한다. */
	private static final AtomicInteger IP = new AtomicInteger();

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

	private Tree tree;

	@BeforeEach
	void 트리와_캐릭터와_볼을_만든다() {
		characterRepository.save(new PackCharacter(PIKACHU, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		ballRepository.save(new Ball(POKE_BALL, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		User owner = new User(Provider.KAKAO, "read-only-owner");
		owner.assignNickname("지우");
		tree = treeRepository.saveAndFlush(new Tree("rOnly00001", userRepository.save(owner)));
	}

	// --- POST /api/v1/trees/{treeId}/messages

	@Test
	void 읽기_전용_시각_직전까지는_친구_편지를_받는다() throws Exception {
		now(BEFORE_CLOSE);

		mockMvc.perform(sendMessage()).andExpect(status().isCreated());

		assertThat(messageRepository.countByTreeId(tree.getId())).isEqualTo(1);
	}

	@Test
	void 읽기_전용_시각부터는_친구_편지가_403_LETTERS_CLOSED다() throws Exception {
		now(CLOSE);

		mockMvc.perform(sendMessage())
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("LETTERS_CLOSED"));

		assertThat(messageRepository.countByTreeId(tree.getId())).isZero();
	}

	// --- POST /api/v1/trees

	@Test
	void 읽기_전용_시각_직전까지는_트리를_만든다() throws Exception {
		now(BEFORE_CLOSE);
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "read-only-new"));

		mockMvc.perform(createTree(user)).andExpect(status().isCreated());

		assertThat(treeRepository.existsByOwnerId(user.getId())).isTrue();
	}

	@Test
	void 읽기_전용_시각부터는_트리_만들기가_403_TREE_CREATION_CLOSED이고_닉네임도_정하지_않는다() throws Exception {
		now(CLOSE);
		User user = userRepository.saveAndFlush(new User(Provider.KAKAO, "read-only-new"));

		mockMvc.perform(createTree(user))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("TREE_CREATION_CLOSED"));

		assertThat(treeRepository.existsByOwnerId(user.getId())).isFalse();
		assertThat(userRepository.findById(user.getId()).orElseThrow().getNickname()).isNull();
	}

	// --- GET /api/v1/trees/{treeId}

	@Test
	void 트리_보기의_acceptingLetters는_읽기_전용_시각에_false가_된다() throws Exception {
		String path = "/api/v1/trees/" + tree.getPublicId();

		now(BEFORE_CLOSE);
		mockMvc.perform(get(path)).andExpect(jsonPath("$.acceptingLetters").value(true));
		mockMvc.perform(get(path).with(loginAs(tree.getOwner()))).andExpect(jsonPath("$.acceptingLetters").value(true));

		now(CLOSE);
		mockMvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.acceptingLetters").value(false));
		mockMvc.perform(get(path).with(loginAs(tree.getOwner()))).andExpect(jsonPath("$.acceptingLetters").value(false));
	}

	@Test
	void 편지_수를_숨긴_트리의_방문자_응답에도_acceptingLetters가_있다() throws Exception {
		tree.setHideMessageCount(true);
		treeRepository.saveAndFlush(tree);
		String path = "/api/v1/trees/" + tree.getPublicId();

		now(BEFORE_CLOSE);
		mockMvc.perform(get(path))
			.andExpect(jsonPath("$.messageCount").doesNotExist())
			.andExpect(jsonPath("$.acceptingLetters").value(true));

		now(CLOSE);
		mockMvc.perform(get(path))
			.andExpect(jsonPath("$.messageCount").doesNotExist())
			.andExpect(jsonPath("$.acceptingLetters").value(false));
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(ZoneId.of("Asia/Seoul"));
	}

	private MockHttpServletRequestBuilder sendMessage() {
		String ip = "10.150." + (IP.incrementAndGet() / 250) + "." + (IP.get() % 250 + 1);
		String body = """
				{"requestId":"%s","nickname":"피카츄친구","content":"메리 크리스마스!","characterId":%d,"ballId":%d}
				""".formatted(UUID.randomUUID(), PIKACHU, POKE_BALL);
		return post("/api/v1/trees/{treeId}/messages", tree.getPublicId()).contentType(MediaType.APPLICATION_JSON)
			.content(body)
			.with(request -> {
				request.setRemoteAddr(ip);
				return request;
			});
	}

	private static MockHttpServletRequestBuilder createTree(User user) {
		return post("/api/v1/trees").with(loginAs(user))
			.with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"nickname\":\"새친구\"}");
	}

}
