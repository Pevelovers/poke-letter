package com.pokeletter.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

/** 1/31 읽기 전용 이후 새 계정을 만들지 않는다 (POL-END-04, #150). 이미 있는 계정의 로그인은 그대로 된다. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Transactional
class SignupClosedTests {

	/** 2027-01-30T23:59:59+09:00 */
	private static final Instant BEFORE_CLOSE = Instant.parse("2027-01-30T14:59:59Z");

	/** 2027-01-31T00:00:00+09:00 (기본 {@code letters-close-at}) */
	private static final Instant CLOSE = Instant.parse("2027-01-30T15:00:00Z");

	@Autowired
	LoginUserRegistrar registrar;

	@Autowired
	UserRepository userRepository;

	@Autowired
	AuthProperties authProperties;

	@Autowired
	EntityManager entityManager;

	@MockitoBean
	Clock clock;

	@Test
	void 읽기_전용_시각_직전까지는_처음_로그인하면_계정을_만든다() {
		now(BEFORE_CLOSE);

		User created = registrar.findOrCreate(Provider.KAKAO, "signup-new");

		assertThat(userRepository.findByProviderAndProviderUserId(Provider.KAKAO, "signup-new")).isPresent();
		assertThat(created.getId()).isNotNull();
	}

	@Test
	void 읽기_전용_시각부터는_처음_로그인해도_계정을_만들지_않는다() {
		now(CLOSE);

		assertThatThrownBy(() -> registrar.findOrCreate(Provider.KAKAO, "signup-new"))
			.isInstanceOf(SignupClosedException.class);

		assertThat(userRepository.findByProviderAndProviderUserId(Provider.KAKAO, "signup-new")).isEmpty();
	}

	@Test
	void 읽기_전용_시각_이후에도_이미_있는_계정은_로그인한다() {
		User existing = userRepository.saveAndFlush(new User(Provider.GOOGLE, "signup-existing"));
		now(CLOSE);

		User loggedIn = registrar.findOrCreate(Provider.GOOGLE, "signup-existing");

		assertThat(loggedIn.getId()).isEqualTo(existing.getId());
	}

	@Test
	void 읽기_전용_시각_이후에도_칠일_안이면_탈퇴를_취소하고_로그인한다() {
		User existing = withdrawnAt(CLOSE.minus(Duration.ofDays(1)));
		now(CLOSE);

		User loggedIn = registrar.findOrCreate(Provider.KAKAO, "signup-withdrawn");

		assertThat(loggedIn.getId()).isEqualTo(existing.getId());
		assertThat(loggedIn.getWithdrawnAt()).isNull();
	}

	@Test
	void 읽기_전용_시각_이후_칠일이_지난_탈퇴_계정은_지우기만_하고_새로_만들지_않는다() {
		withdrawnAt(CLOSE.minus(User.WITHDRAWAL_GRACE));
		now(CLOSE);

		assertThatThrownBy(() -> registrar.findOrCreate(Provider.KAKAO, "signup-withdrawn"))
			.isInstanceOf(SignupClosedException.class);

		entityManager.clear();
		assertThat(userRepository.findByProviderAndProviderUserId(Provider.KAKAO, "signup-withdrawn")).isEmpty();
	}

	@Test
	void 가입_마감이면_첫_화면의_가입_마감_안내로_보내고_다른_실패는_기존_실패_경로로_보낸다() throws Exception {
		assertThat(authProperties.signupClosedUrl()).isEqualTo("/?loginError=signup-closed");
		var handler = new LoggingAuthenticationFailureHandler(authProperties.failureUrl(),
				authProperties.signupClosedUrl());

		MockHttpServletResponse closed = fail(handler, new SignupClosedException());
		MockHttpServletResponse other = fail(handler,
				new OAuth2AuthenticationException(new OAuth2Error("invalid_user_info")));

		assertThat(closed.getRedirectedUrl()).isEqualTo("/?loginError=signup-closed");
		assertThat(other.getRedirectedUrl()).isEqualTo("/?loginError=true");
	}

	private static MockHttpServletResponse fail(LoggingAuthenticationFailureHandler handler,
			OAuth2AuthenticationException exception) throws Exception {
		MockHttpServletRequest request = new MockHttpServletRequest("GET", "/login/oauth2/code/kakao");
		MockHttpServletResponse response = new MockHttpServletResponse();
		handler.onAuthenticationFailure(request, response, exception);
		return response;
	}

	private User withdrawnAt(Instant requestedAt) {
		User user = new User(Provider.KAKAO, "signup-withdrawn");
		user.requestWithdrawal(requestedAt);
		return userRepository.saveAndFlush(user);
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(ZoneId.of("Asia/Seoul"));
	}

}
