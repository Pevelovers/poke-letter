package com.pokeletter.auth;

import jakarta.servlet.http.HttpSession;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 로그인 설정.
 *
 * @param enabledProviders 켜진 로그인 제공자 (POL-ACC-02). 꺼진 제공자로는 로그인을 시작할 수 없다
 * @param successUrl 로그인 성공 후 이동할 경로
 * @param failureUrl 로그인 실패 후 이동할 경로
 * @param signupClosedUrl 읽기 전용 기간에 계정이 없는 사람이 로그인했을 때 이동할 경로 (#150)
 * @param sessionTimeout 로그인에 성공한 세션의 유지 기간 (POL-ACC-03). 로그인 전 세션은
 * {@code server.servlet.session.timeout}을 쓴다 (#430)
 */
@ConfigurationProperties("pokeletter.auth")
public record AuthProperties(List<String> enabledProviders, String successUrl, String failureUrl,
		String signupClosedUrl, Duration sessionTimeout) {

	/** 로그인에 성공한 세션을 로그인 유지 기간만큼 늘린다. */
	public void keepLoggedIn(HttpSession session) {
		session.setMaxInactiveInterval(Math.toIntExact(sessionTimeout.toSeconds()));
	}

	public boolean isEnabled(String registrationId) {
		return enabledProviders.stream().anyMatch(id -> id.trim().equalsIgnoreCase(registrationId));
	}

	public List<String> enabledProviderIds() {
		return enabledProviders.stream().map(id -> id.trim().toLowerCase(Locale.ROOT)).toList();
	}

}
