package com.pokeletter.publicletter;

import static com.pokeletter.publicletter.PublicLetterWriteApiTests.loginAs;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * 같은 사람이 동시에 보내도 하루 한도를 넘지 않는지 (TD-16). 요청마다 실제로 커밋해야 하므로 테스트 트랜잭션을 쓰지 않고
 * 끝나면 지운다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class PublicLetterWriteConcurrencyTests {

	private static final String USER_PREFIX = "public-letter-concurrency-";

	private static final int[] DEX_NOS = { 9101, 9102, 9103, 9104 };

	private static final int BALL_ID = 91;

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
	JdbcTemplate jdbcTemplate;

	@MockitoBean
	Clock clock;

	private User sky;

	@BeforeEach
	void 포켓몬과_볼과_작성자를_만든다() {
		// 2026-12-20T15:00+09:00
		given(clock.instant()).willReturn(Instant.parse("2026-12-20T06:00:00Z"));
		given(clock.getZone()).willReturn(ZoneId.of("Asia/Seoul"));
		for (int dexNo : DEX_NOS) {
			characterRepository.save(new PackCharacter(dexNo * 100, "pokemon", dexNo, "base", "포켓몬" + dexNo,
					"https://raw/sprites/pokemon/" + dexNo + ".png", (short) 1, "normal", null, dexNo));
		}
		ballRepository.save(new Ball(BALL_ID, "concurrency-ball", "테스트볼", "https://img/items/test.png", 99));
		User user = new User(Provider.KAKAO, USER_PREFIX + UUID.randomUUID());
		user.assignNickname("하늘");
		sky = userRepository.save(user);
	}

	@AfterEach
	void 만든_데이터를_지운다() {
		// 편지는 ON DELETE CASCADE로 함께 지워진다
		jdbcTemplate.update("DELETE FROM users WHERE provider_user_id LIKE ?", USER_PREFIX + "%");
		for (int dexNo : DEX_NOS) {
			jdbcTemplate.update("DELETE FROM characters WHERE id = ?", dexNo * 100);
		}
		jdbcTemplate.update("DELETE FROM balls WHERE id = ?", BALL_ID);
	}

	@Test
	void 오늘_2통_보낸_사람이_동시에_2통을_보내면_하나만_저장된다() throws Exception {
		assertThat(send(DEX_NOS[0], UUID.randomUUID().toString())).isEqualTo(201);
		assertThat(send(DEX_NOS[1], UUID.randomUUID().toString())).isEqualTo(201);

		List<Integer> statuses = concurrently(() -> send(DEX_NOS[2], UUID.randomUUID().toString()),
				() -> send(DEX_NOS[3], UUID.randomUUID().toString()));

		assertThat(statuses).containsExactlyInAnyOrder(201, 409);
		assertThat(countLetters()).isEqualTo(3);
	}

	@Test
	void 같은_요청_번호를_동시에_보내면_하나만_저장되고_둘_다_같은_편지를_받는다() throws Exception {
		String requestId = UUID.randomUUID().toString();

		List<Integer> statuses = concurrently(() -> send(DEX_NOS[0], requestId), () -> send(DEX_NOS[0], requestId));

		assertThat(statuses).containsExactlyInAnyOrder(201, 200);
		assertThat(countLetters()).isEqualTo(1);
	}

	private long countLetters() {
		return jdbcTemplate.queryForObject("SELECT COUNT(*) FROM public_letters WHERE author_id = ?", Long.class,
				sky.getId());
	}

	@SafeVarargs
	private List<Integer> concurrently(Callable<Integer>... requests) throws Exception {
		CountDownLatch start = new CountDownLatch(1);
		List<Integer> statuses = new ArrayList<>();
		try (ExecutorService executor = Executors.newFixedThreadPool(requests.length)) {
			List<Future<Integer>> futures = new ArrayList<>();
			for (Callable<Integer> request : requests) {
				futures.add(executor.submit(() -> {
					start.await();
					return request.call();
				}));
			}
			start.countDown();
			for (Future<Integer> future : futures) {
				statuses.add(future.get());
			}
		}
		return statuses;
	}

	private int send(int dexNo, String requestId) throws Exception {
		return mockMvc
			.perform(post("/api/v1/pokemon-trees/{dexNo}/letters", dexNo).with(loginAs(sky))
				.with(csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"requestId":"%s","content":"안녕","ballId":%d}
						""".formatted(requestId, BALL_ID)))
			.andReturn()
			.getResponse()
			.getStatus();
	}

}
