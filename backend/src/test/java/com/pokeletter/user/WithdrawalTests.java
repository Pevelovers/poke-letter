package com.pokeletter.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.auth.LoginUserRegistrar;
import com.pokeletter.auth.OAuth2LoginUser;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.message.Message;
import com.pokeletter.message.MessageRepository;
import com.pokeletter.publicletter.PublicLetter;
import com.pokeletter.publicletter.PublicLetterReport;
import com.pokeletter.publicletter.PublicLetterReportRepository;
import com.pokeletter.publicletter.PublicLetterRepository;
import com.pokeletter.publicletter.ReplyOpening;
import com.pokeletter.publicletter.ReplyOpeningRepository;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** 탈퇴 7일 유예: 숨김, 로그인 복구, 7일 뒤 삭제 (POL-PRV-03, TD-10, #91). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class WithdrawalTests {

	private static final Instant WITHDRAWN = Instant.parse("2026-12-10T03:00:00Z");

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

	@Autowired
	PublicLetterRepository publicLetterRepository;

	@Autowired
	PublicLetterReportRepository reportRepository;

	@Autowired
	ReplyOpeningRepository openingRepository;

	@Autowired
	LoginUserRegistrar registrar;

	@Autowired
	WithdrawalPurgeJob purgeJob;

	@Autowired
	EntityManager entityManager;

	@MockitoBean
	Clock clock;

	private User owner;

	private Tree tree;

	@BeforeEach
	void 트리_주인을_만든다() {
		now(WITHDRAWN);
		owner = new User(Provider.KAKAO, "withdraw-owner");
		owner.assignNickname("지우");
		owner = userRepository.save(owner);
		tree = treeRepository.saveAndFlush(new Tree("aB3dE5fG7h", owner));
	}

	@AfterEach
	void 요청_정보를_지운다() {
		RequestContextHolder.resetRequestAttributes();
	}

	// --- 유예 중 숨김

	@Test
	void 유예_중인_사람의_트리는_없는_트리로_보인다() throws Exception {
		withdraw(owner);

		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId()))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
		mockMvc.perform(get("/t/{treeId}", tree.getPublicId()))
			.andExpect(status().isOk())
			.andExpect(content().string(not(containsString("지우"))));
		mockMvc
			.perform(post("/api/v1/trees/{treeId}/messages", tree.getPublicId()).contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"requestId":"%s","nickname":"이슬","content":"안녕","characterId":2500,"ballId":4}
						""".formatted(UUID.randomUUID()))
				.with(request -> {
					request.setRemoteAddr("10.9.0.1");
					return request;
				}))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"));
	}

	@Test
	void 다른_기기에_남은_세션으로는_내_정보를_볼_수_없다() throws Exception {
		withdraw(owner);

		mockMvc.perform(get("/api/v1/me").with(loginAs(owner))).andExpect(status().isUnauthorized());
	}

	// --- 로그인 복구

	@Test
	void 칠일_안에_로그인하면_탈퇴가_취소되고_트리가_다시_보인다() throws Exception {
		withdraw(owner);
		now(WITHDRAWN.plus(Duration.ofDays(7)).minusSeconds(1));

		User loggedIn = registrar.findOrCreate(Provider.KAKAO, "withdraw-owner");

		assertThat(loggedIn.getId()).isEqualTo(owner.getId());
		assertThat(loggedIn.getWithdrawnAt()).isNull();
		mockMvc.perform(get("/api/v1/trees/{treeId}", tree.getPublicId())).andExpect(status().isOk());
	}

	@Test
	void 복구한_로그인의_세션에_한_번만_알린다() throws Exception {
		withdraw(owner);
		MockHttpServletRequest loginRequest = new MockHttpServletRequest();
		RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(loginRequest));

		registrar.findOrCreate(Provider.KAKAO, "withdraw-owner");

		MockHttpSession session = (MockHttpSession) loginRequest.getSession();
		mockMvc.perform(get("/api/v1/me").session(session).with(loginAs(owner)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.withdrawalCancelled").value(true));
		mockMvc.perform(get("/api/v1/me").session(session).with(loginAs(owner)))
			.andExpect(jsonPath("$.withdrawalCancelled").value(false));
	}

	@Test
	void 탈퇴하지_않은_계정의_로그인은_알리지_않는다() throws Exception {
		MockHttpServletRequest loginRequest = new MockHttpServletRequest();
		RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(loginRequest));

		registrar.findOrCreate(Provider.KAKAO, "withdraw-owner");

		mockMvc.perform(get("/api/v1/me").session((MockHttpSession) loginRequest.getSession()).with(loginAs(owner)))
			.andExpect(jsonPath("$.withdrawalCancelled").value(false));
	}

	@Test
	void 칠일이_지났는데_아직_지워지지_않았으면_로그인할_때_지우고_새_계정을_만든다() {
		withdraw(owner);
		now(WITHDRAWN.plus(Duration.ofDays(7)));

		User loggedIn = registrar.findOrCreate(Provider.KAKAO, "withdraw-owner");

		assertThat(loggedIn.getId()).isNotEqualTo(owner.getId());
		assertThat(loggedIn.getNickname()).isNull();
		assertThat(loggedIn.getWithdrawnAt()).isNull();
		assertThat(userRepository.findById(owner.getId())).isEmpty();
		assertThat(treeRepository.findByPublicId(tree.getPublicId())).isEmpty();
	}

	// --- 7일 뒤 삭제

	@Test
	void 삭제_작업은_정확히_7일이_지난_계정만_지운다() {
		withdraw(owner);
		User recent = userRepository.save(new User(Provider.GOOGLE, "recent"));
		recent.requestWithdrawal(WITHDRAWN.plusSeconds(1));
		User active = userRepository.saveAndFlush(new User(Provider.NAVER, "active"));
		entityManager.flush();
		now(WITHDRAWN.plus(Duration.ofDays(7)));

		assertThat(purgeJob.purge()).isEqualTo(1);

		assertThat(userRepository.findById(owner.getId())).isEmpty();
		assertThat(userRepository.findById(recent.getId())).isPresent();
		assertThat(userRepository.findById(active.getId())).isPresent();
	}

	@Test
	void 삭제하면_트리_메시지_공용_편지_답장_기록_신고가_함께_지워진다() {
		PackCharacter pikachu = characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄",
				"https://raw/sprites/pokemon/25.png", (short) 1, "electric", null, 1));
		Ball ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/poke-ball.png", 1));
		messageRepository
			.save(new Message(tree, UUID.randomUUID().toString(), "이슬", "안녕", pikachu, false, ball));
		User friend = userRepository.save(new User(Provider.GOOGLE, "friend"));
		PublicLetter ownersLetter = publicLetterRepository
			.save(new PublicLetter(owner, 25, "피카츄 안녕", ball, UUID.randomUUID().toString()));
		PublicLetter friendsLetter = publicLetterRepository
			.save(new PublicLetter(friend, 25, "피카츄 반가워", ball, UUID.randomUUID().toString()));
		entityManager.flush();
		entityManager.persist(new PublicLetterReport(friendsLetter.getId(), owner.getId()));
		entityManager.persist(new PublicLetterReport(ownersLetter.getId(), friend.getId()));
		entityManager.persist(new ReplyOpening(owner.getId(), 25));
		withdraw(owner);
		now(WITHDRAWN.plus(Duration.ofDays(8)));

		purgeJob.purge();

		assertThat(treeRepository.count()).isZero();
		assertThat(messageRepository.count()).isZero();
		assertThat(publicLetterRepository.findAll()).extracting(PublicLetter::getId)
			.containsExactly(friendsLetter.getId());
		assertThat(reportRepository.count()).isZero();
		assertThat(openingRepository.count()).isZero();
		assertThat(userRepository.findById(friend.getId())).isPresent();
	}

	private void withdraw(User user) {
		User managed = userRepository.findById(user.getId()).orElseThrow();
		managed.requestWithdrawal(WITHDRAWN);
		userRepository.saveAndFlush(managed);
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
