package com.pokeletter.tree;

import static com.pokeletter.tree.TreeApiTests.loginAs;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 1인 1트리를 DB 제약으로 보장하는지 (POL-TRE-01). 요청마다 실제로 커밋해야 하므로 테스트 트랜잭션을 쓰지 않고 끝나면
 * 지운다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class TreeCreateConflictTests {

	private static final String USER_PREFIX = "conflict-test-";

	@Autowired
	MockMvc mockMvc;

	@Autowired
	UserRepository userRepository;

	@Autowired
	TreeRepository treeRepository;

	@Autowired
	JdbcTemplate jdbcTemplate;

	@Autowired
	PlatformTransactionManager transactionManager;

	@MockitoBean
	TreeIdGenerator idGenerator;

	@AfterEach
	void 만든_계정과_트리를_지운다() {
		// 트리는 ON DELETE CASCADE로 함께 지워진다
		jdbcTemplate.update("DELETE FROM users WHERE provider_user_id LIKE ?", USER_PREFIX + "%");
	}

	@Test
	void 같은_사용자의_동시_요청_2개는_하나만_201이고_하나는_409다() throws Exception {
		User user = userRepository.save(new User(Provider.KAKAO, USER_PREFIX + "1"));
		AtomicInteger sequence = new AtomicInteger();
		given(idGenerator.next()).willAnswer(invocation -> "concurren" + sequence.incrementAndGet());

		CountDownLatch start = new CountDownLatch(1);
		Callable<Integer> request = () -> {
			start.await();
			return mockMvc.perform(createTree(user)).andReturn().getResponse().getStatus();
		};
		List<Integer> statuses = new ArrayList<>();
		try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
			List<Future<Integer>> futures = List.of(executor.submit(request), executor.submit(request));
			start.countDown();
			for (Future<Integer> future : futures) {
				statuses.add(future.get());
			}
		}

		assertThat(statuses).containsExactlyInAnyOrder(201, 409);
		assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM trees WHERE owner_id = ?", Long.class,
				user.getId())).isEqualTo(1L);
	}

	@Test
	void 확인을_통과한_뒤_다른_요청이_먼저_트리를_만들면_제약_위반을_409로_바꾼다() throws Exception {
		User user = userRepository.save(new User(Provider.KAKAO, USER_PREFIX + "1"));
		// 이미 있는지 확인한 뒤 공유 ID를 만들 때, 다른 트랜잭션이 같은 사용자의 트리를 먼저 커밋한다
		given(idGenerator.next()).willAnswer(invocation -> {
			TransactionTemplate other = new TransactionTemplate(transactionManager);
			other.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
			other.executeWithoutResult(status -> jdbcTemplate
				.update("INSERT INTO trees (public_id, owner_id) VALUES ('otherTree1', ?)", user.getId()));
			return "secondTree";
		});

		mockMvc.perform(createTree(user))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value("TREE_ALREADY_EXISTS"));

		assertThat(treeRepository.findByOwnerId(user.getId())).map(Tree::getPublicId).contains("otherTree1");
		// 실패한 요청의 닉네임 저장도 롤백된다
		assertThat(userRepository.findById(user.getId()).orElseThrow().getNickname()).isNull();
	}

	@Test
	void 공유_ID가_겹치면_새_ID로_다시_시도한다() throws Exception {
		User other = new User(Provider.GOOGLE, USER_PREFIX + "other");
		other.assignNickname("이슬");
		treeRepository.save(new Tree("takenTree1", userRepository.save(other)));
		User user = userRepository.save(new User(Provider.KAKAO, USER_PREFIX + "1"));
		given(idGenerator.next()).willReturn("takenTree1", "freshTree1");

		mockMvc.perform(createTree(user))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.treeId").value("freshTree1"))
			.andExpect(jsonPath("$.ownerNickname").value("지우"));

		assertThat(userRepository.findById(user.getId()).orElseThrow().getNickname()).isEqualTo("지우");
	}

	private static org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder createTree(User user) {
		return post("/api/v1/trees").with(loginAs(user))
			.with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"nickname\":\"지우\"}");
	}

}
