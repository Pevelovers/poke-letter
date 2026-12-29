package com.pokeletter.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.TestingAuthenticationToken;

/** OAuth 로그인에 성공한 세션은 로그인 유지 기간(30일, POL-ACC-03)으로 늘린다 (#430). */
class LoginSuccessHandlerTests {

	final AuthProperties properties = new AuthProperties(List.of("google", "kakao"), "/me", "/?loginError=true",
			"/?loginError=signup-closed", Duration.ofDays(30));

	@Test
	void 로그인에_성공한_세션은_30일이고_성공_경로로_간다() throws Exception {
		MockHttpServletRequest request = new MockHttpServletRequest();
		MockHttpSession session = new MockHttpSession();
		session.setMaxInactiveInterval((int) Duration.ofMinutes(30).toSeconds());
		request.setSession(session);
		MockHttpServletResponse response = new MockHttpServletResponse();

		new LoginSuccessHandler(properties).onAuthenticationSuccess(request, response,
				new TestingAuthenticationToken("user", null));

		assertThat(session.getMaxInactiveInterval()).isEqualTo((int) Duration.ofDays(30).toSeconds());
		assertThat(response.getRedirectedUrl()).isEqualTo("/me");
	}

}
