package com.pokeletter.auth;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;

/**
 * OAuth 로그인에 성공하면 세션을 로그인 유지 기간(30일, POL-ACC-03)으로 늘리고 성공 경로로 보낸다.
 *
 * <p>로그인 전 세션(인가 요청을 담아 두는 세션)은 짧은 기본 유지 시간을 쓴다. 로그인에 성공한 세션만 길게 둔다 (#430).
 */
public class LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

	private final AuthProperties authProperties;

	public LoginSuccessHandler(AuthProperties authProperties) {
		super(authProperties.successUrl());
		setAlwaysUseDefaultTargetUrl(true);
		this.authProperties = authProperties;
	}

	@Override
	public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
			Authentication authentication) throws IOException, ServletException {
		authProperties.keepLoggedIn(request.getSession());
		super.onAuthenticationSuccess(request, response, authentication);
	}

}
