package com.pokeletter.report;

import static com.pokeletter.report.ReportApiTests.loginAs;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.publicletter.PublicLetter;
import com.pokeletter.publicletter.PublicLetterReport;
import com.pokeletter.publicletter.PublicLetterReportRepository;
import com.pokeletter.publicletter.PublicLetterRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

/**
 * 신고가 동시에 와도 5건째에 숨기는지 (POL-RPT-02). 요청마다 실제로 커밋해야 하므로 테스트 트랜잭션을 쓰지 않고 끝나면
 * 지운다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class ReportConcurrencyTests {

	private static final String USER_PREFIX = "report-concurrency-";

	private static final int BALL_ID = 92;

	@Autowired
	MockMvc mockMvc;

	@Autowired
	UserRepository userRepository;

	@Autowired
	PublicLetterRepository letterRepository;

	@Autowired
	PublicLetterReportRepository reportRepository;

	@Autowired
	BallRepository ballRepository;

	@Autowired
	JdbcTemplate jdbcTemplate;

	@AfterEach
	void 만든_데이터를_지운다() {
		// 편지와 신고는 ON DELETE CASCADE로 함께 지워진다
		jdbcTemplate.update("DELETE FROM users WHERE provider_user_id LIKE ?", USER_PREFIX + "%");
		jdbcTemplate.update("DELETE FROM balls WHERE id = ?", BALL_ID);
	}

	@Test
	void 신고_3건인_편지에_2명이_동시에_신고하면_숨긴다() throws Exception {
		Ball ball = ballRepository.save(new Ball(BALL_ID, "report-ball", "테스트볼", "https://img/items/test.png", 99));
		PublicLetter letter = letterRepository
			.save(new PublicLetter(user("author"), 25, "피카츄 안녕", ball, UUID.randomUUID().toString()));
		for (int i = 1; i <= 3; i++) {
			reportRepository.save(new PublicLetterReport(letter.getId(), user("before" + i).getId()));
		}
		List<User> reporters = List.of(user("now1"), user("now2"));

		CountDownLatch start = new CountDownLatch(1);
		List<Integer> statuses = new ArrayList<>();
		try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
			List<Future<Integer>> futures = new ArrayList<>();
			for (User reporter : reporters) {
				futures.add(executor.submit(() -> {
					start.await();
					return mockMvc
						.perform(post("/api/v1/public-letters/{letterId}/reports", letter.getId())
							.with(loginAs(reporter))
							.with(csrf()))
						.andReturn()
						.getResponse()
						.getStatus();
				}));
			}
			start.countDown();
			for (Future<Integer> future : futures) {
				statuses.add(future.get());
			}
		}

		assertThat(statuses).containsExactly(204, 204);
		assertThat(reportRepository.countByIdPublicLetterId(letter.getId())).isEqualTo(5);
		assertThat(letterRepository.findById(letter.getId()).orElseThrow().isHidden()).isTrue();
	}

	private User user(String name) {
		return userRepository.save(new User(Provider.KAKAO, USER_PREFIX + name + "-" + UUID.randomUUID()));
	}

}
