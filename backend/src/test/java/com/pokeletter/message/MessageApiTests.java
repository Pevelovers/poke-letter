package com.pokeletter.message;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

/**
 * 메시지 보내기 (POL-MSG, POL-FLT, POL-ABU, #81). 잠금과 동시 요청을 확인하려고 요청마다 실제로 커밋하므로 테스트 트랜잭션을 쓰지
 * 않고 끝나면 지운다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class MessageApiTests {

	private static final String OWNER_PREFIX = "message-test-";

	private static final int PIKACHU = 2500;

	private static final int POKE_BALL = 4;

	/** 테스트마다 다른 IP로 보내 횟수 제한(1분 5회)이 다른 테스트에 번지지 않게 한다. */
	private static final AtomicInteger IP = new AtomicInteger();

	@Autowired
	MockMvc mockMvc;

	@Autowired
	JsonMapper jsonMapper;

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

	@Autowired
	JdbcTemplate jdbcTemplate;

	private Tree tree;

	private String ip;

	@BeforeEach
	void 트리와_캐릭터와_볼을_만든다() {
		characterRepository.save(new PackCharacter(PIKACHU, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		ballRepository.save(new Ball(POKE_BALL, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		User owner = new User(Provider.KAKAO, OWNER_PREFIX + UUID.randomUUID());
		owner.assignNickname("지우");
		tree = treeRepository.save(new Tree("msgTest001", userRepository.save(owner)));
		ip = "10.0." + (IP.incrementAndGet() / 250) + "." + (IP.get() % 250 + 1);
	}

	@AfterEach
	void 만든_데이터를_지운다() {
		// 트리와 메시지는 ON DELETE CASCADE로 함께 지워진다
		jdbcTemplate.update("DELETE FROM users WHERE provider_user_id LIKE ?", OWNER_PREFIX + "%");
		jdbcTemplate.update("DELETE FROM characters WHERE id = ?", PIKACHU);
		jdbcTemplate.update("DELETE FROM balls WHERE id = ?", POKE_BALL);
	}

	@Test
	void 로그인과_CSRF_없이_보내면_201과_장식_정보를_돌려준다() throws Exception {
		mockMvc.perform(send(body()))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.messageId").isNumber())
			.andExpect(jsonPath("$.nickname").value("피카츄친구"))
			.andExpect(jsonPath("$.ball.ballId").value(POKE_BALL))
			.andExpect(jsonPath("$.ball.name").value("몬스터볼"))
			.andExpect(jsonPath("$.shiny").value(false))
			.andExpect(jsonPath("$.character.characterId").value(PIKACHU))
			.andExpect(jsonPath("$.character.name").value("피카츄"))
			.andExpect(jsonPath("$.character.imageUrl").value("https://raw/sprites/pokemon/25.png"))
			.andExpect(jsonPath("$", not(hasKey("content"))));

		Message saved = messageRepository.findAll().getFirst();
		assertThat(saved.getContent()).isEqualTo("메리 크리스마스!");
		assertThat(saved.getTree().getId()).isEqualTo(tree.getId());
	}

	@Test
	void 이로치면_저장하고_이로치_이미지를_돌려준다() throws Exception {
		mockMvc.perform(send(body("shiny", true)))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.shiny").value(true))
			.andExpect(jsonPath("$.character.imageUrl").value("https://raw/sprites/pokemon/shiny/25.png"));

		assertThat(messageRepository.findAll().getFirst().isShiny()).isTrue();
	}

	@Test
	void 욕설은_가려서_저장한다() throws Exception {
		mockMvc.perform(send(body("nickname", "씨발친구", "content", "이 씨 발 진짜")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.nickname").value("**친구"));

		Message saved = messageRepository.findAll().getFirst();
		assertThat(saved.getNickname()).isEqualTo("**친구");
		assertThat(saved.getContent()).isEqualTo("이 * * 진짜");
	}

	@Test
	void 가리기를_허락하지_않으면_422와_걸린_칸_이름만_주고_저장하지_않는다() throws Exception {
		mockMvc.perform(send(body("content", "씨발", "allowMasking", false)))
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_CONTENT"))
			.andExpect(jsonPath("$.fields.content").value("부적절한 표현이 있어요."))
			.andExpect(jsonPath("$.fields", not(hasKey("nickname"))))
			.andExpect(content().string(not(containsString("씨발"))));

		assertThat(messageRepository.count()).isZero();
	}

	@Test
	void 가리기를_허락하지_않아도_걸리지_않으면_그대로_저장한다() throws Exception {
		mockMvc.perform(send(body("allowMasking", false))).andExpect(status().isCreated());
	}

	@Test
	void 거절된_요청_번호로_고쳐_보내면_새로_저장한다() throws Exception {
		String requestId = UUID.randomUUID().toString();
		mockMvc.perform(send(body("requestId", requestId, "content", "씨발", "allowMasking", false)))
			.andExpect(status().isUnprocessableContent());

		mockMvc.perform(send(body("requestId", requestId, "content", "고쳤어", "allowMasking", true)))
			.andExpect(status().isCreated());

		assertThat(messageRepository.findAll()).singleElement().extracting(Message::getContent).isEqualTo("고쳤어");
	}

	@Test
	void 같은_요청_번호로_다시_보내면_200과_처음_편지를_돌려준다() throws Exception {
		String requestId = UUID.randomUUID().toString();
		String first = mockMvc.perform(send(body("requestId", requestId)))
			.andExpect(status().isCreated())
			.andReturn()
			.getResponse()
			.getContentAsString();

		String second = mockMvc.perform(send(body("requestId", requestId, "content", "다른 내용")))
			.andExpect(status().isOk())
			.andReturn()
			.getResponse()
			.getContentAsString();

		assertThat(second).isEqualTo(first);
		assertThat(messageRepository.findAll()).singleElement()
			.extracting(Message::getContent)
			.isEqualTo("메리 크리스마스!");
	}

	@Test
	void 글자_수는_코드_포인트로_세고_줄바꿈은_정규화한다() throws Exception {
		mockMvc.perform(send(body("nickname", "🎄".repeat(10), "content", "🎄".repeat(499) + "\r\n")))
			.andExpect(status().isCreated());
		mockMvc.perform(send(body("content", "가".repeat(250) + "\r\n" + "나".repeat(249))))
			.andExpect(status().isCreated());

		assertThat(messageRepository.findAll()).anySatisfy(m -> assertThat(m.getContent()).contains("가\n나"));
	}

	@Test
	void 제어_문자와_글자_방향_문자는_지우고_저장한다() throws Exception {
		mockMvc.perform(send(body("nickname", "이\u202E슬\t", "content", "메리\u0000 크리\u2066스마스!\n👨‍👩‍👧")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.nickname").value("이슬"));

		assertThat(messageRepository.findAll()).singleElement().satisfies(m -> {
			assertThat(m.getNickname()).isEqualTo("이슬");
			assertThat(m.getContent()).isEqualTo("메리 크리스마스!\n👨‍👩‍👧");
		});
	}

	@Test
	void 입력값이_틀리면_400과_칸_이름을_준다() throws Exception {
		expectInvalid(body("nickname", ""), "nickname");
		expectInvalid(body("nickname", "가".repeat(11)), "nickname");
		expectInvalid(body("content", "   "), "content");
		expectInvalid(body("content", "🎄".repeat(501)), "content");
		expectInvalid(body("requestId", null), "requestId");
		expectInvalid(body("requestId", "not-a-uuid"), "requestId");
		expectInvalid(body("characterId", null), "characterId");
		expectInvalid(body("ballId", null), "ballId");

		assertThat(messageRepository.count()).isZero();
	}

	@Test
	void 없는_트리_캐릭터_볼은_404다() throws Exception {
		mockMvc.perform(post("/api/v1/trees/{treeId}/messages", "zzzzzzzzzz").contentType(MediaType.APPLICATION_JSON)
			.content(json(body()))
			.with(request -> {
				request.setRemoteAddr(ip);
				return request;
			})).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
		mockMvc.perform(send(body("characterId", 9999)))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("CHARACTER_NOT_FOUND"));
		mockMvc.perform(send(body("ballId", 9999)))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("BALL_NOT_FOUND"));
	}

	@Test
	void 비활성_캐릭터와_볼은_404다() throws Exception {
		jdbcTemplate.update("UPDATE characters SET active = FALSE WHERE id = ?", PIKACHU);
		mockMvc.perform(send(body())).andExpect(jsonPath("$.code").value("CHARACTER_NOT_FOUND"));

		jdbcTemplate.update("UPDATE characters SET active = TRUE WHERE id = ?", PIKACHU);
		jdbcTemplate.update("UPDATE balls SET active = FALSE WHERE id = ?", POKE_BALL);
		mockMvc.perform(send(body())).andExpect(jsonPath("$.code").value("BALL_NOT_FOUND"));
	}

	@Test
	void 트리에_200개면_409이고_이미_보낸_요청_번호는_200이다() throws Exception {
		fill(Tree.MAX_MESSAGES - 1);
		String last = UUID.randomUUID().toString();
		mockMvc.perform(send(body("requestId", last))).andExpect(status().isCreated());

		mockMvc.perform(send(body()))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("TREE_FULL"));
		mockMvc.perform(send(body("requestId", last))).andExpect(status().isOk());

		assertThat(messageRepository.countByTreeId(tree.getId())).isEqualTo(Tree.MAX_MESSAGES);
	}

	@Test
	void 일분에_6번째_요청은_429와_Retry_After다() throws Exception {
		for (int i = 0; i < 5; i++) {
			mockMvc.perform(send(body())).andExpect(status().isCreated());
		}

		mockMvc.perform(send(body()))
			.andExpect(status().isTooManyRequests())
			.andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"))
			.andExpect(header().exists("Retry-After"));

		assertThat(messageRepository.count()).isEqualTo(5);
	}

	@Test
	void 거절된_요청도_횟수에_들어간다() throws Exception {
		for (int i = 0; i < 5; i++) {
			mockMvc.perform(send(body("content", "씨발", "allowMasking", false)))
				.andExpect(status().isUnprocessableContent());
		}

		mockMvc.perform(send(body())).andExpect(status().isTooManyRequests());
	}

	@Test
	void 횟수는_IP마다_따로_센다() throws Exception {
		for (int i = 0; i < 5; i++) {
			mockMvc.perform(send(body())).andExpect(status().isCreated());
		}
		ip = "192.0.2.1";

		mockMvc.perform(send(body())).andExpect(status().isCreated());
	}

	@Test
	void 편지가_199개인_트리에_동시에_2통이_오면_하나만_저장된다() throws Exception {
		fill(Tree.MAX_MESSAGES - 1);

		List<Integer> statuses = concurrently(() -> body(), () -> body());

		assertThat(statuses).containsExactlyInAnyOrder(201, 409);
		assertThat(messageRepository.countByTreeId(tree.getId())).isEqualTo(Tree.MAX_MESSAGES);
	}

	@Test
	void 같은_요청_번호가_동시에_2번_오면_한_통만_저장된다() throws Exception {
		String requestId = UUID.randomUUID().toString();

		List<Integer> statuses = concurrently(() -> body("requestId", requestId), () -> body("requestId", requestId));

		assertThat(statuses).containsExactlyInAnyOrder(201, 200);
		assertThat(messageRepository.countByTreeId(tree.getId())).isEqualTo(1);
	}

	private List<Integer> concurrently(Callable<Map<String, Object>> first, Callable<Map<String, Object>> second)
			throws Exception {
		CountDownLatch start = new CountDownLatch(1);
		List<Callable<Integer>> requests = new ArrayList<>();
		for (Callable<Map<String, Object>> body : List.of(first, second)) {
			Map<String, Object> content = body.call();
			requests.add(() -> {
				start.await();
				return mockMvc.perform(send(content)).andReturn().getResponse().getStatus();
			});
		}
		List<Integer> statuses = new ArrayList<>();
		try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
			List<Future<Integer>> futures = requests.stream().map(executor::submit).toList();
			start.countDown();
			for (Future<Integer> future : futures) {
				statuses.add(future.get());
			}
		}
		return statuses;
	}

	/** 요청을 거치지 않고 편지를 채운다. */
	private void fill(int count) {
		Tree managed = treeRepository.findById(tree.getId()).orElseThrow();
		PackCharacter pikachu = characterRepository.findById(PIKACHU).orElseThrow();
		Ball ball = ballRepository.findById(POKE_BALL).orElseThrow();
		List<Message> messages = new ArrayList<>();
		for (int i = 0; i < count; i++) {
			messages.add(new Message(managed, UUID.randomUUID().toString(), "작성자", "내용", pikachu, false, ball));
		}
		messageRepository.saveAll(messages);
	}

	private void expectInvalid(Map<String, Object> body, String field) throws Exception {
		// 한 테스트에서 여러 번 보내므로 횟수 제한에 걸리지 않게 요청마다 IP를 바꾼다
		ip = "10.1." + (IP.incrementAndGet() / 250) + "." + (IP.get() % 250 + 1);
		mockMvc.perform(send(body))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.fields." + field).exists());
	}

	private MockHttpServletRequestBuilder send(Map<String, Object> body) throws Exception {
		String requestIp = ip;
		return post("/api/v1/trees/{treeId}/messages", tree.getPublicId()).contentType(MediaType.APPLICATION_JSON)
			.content(json(body))
			.with(request -> {
				request.setRemoteAddr(requestIp);
				return request;
			});
	}

	private String json(Map<String, Object> body) throws Exception {
		return jsonMapper.writeValueAsString(body);
	}

	/** 기본 요청 본문. 인자는 (칸 이름, 값) 쌍으로 덮어쓴다. */
	private static Map<String, Object> body(Object... overrides) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("requestId", UUID.randomUUID().toString());
		body.put("nickname", "피카츄친구");
		body.put("content", "메리 크리스마스!");
		body.put("characterId", PIKACHU);
		body.put("ballId", POKE_BALL);
		for (int i = 0; i < overrides.length; i += 2) {
			body.put((String) overrides[i], overrides[i + 1]);
		}
		return body;
	}

}
