package com.pokeletter.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.pokeletter.TestcontainersConfiguration;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Optional;
import org.apache.catalina.Context;
import org.apache.catalina.Manager;
import org.apache.catalina.Session;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.tomcat.TomcatWebServer;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.annotation.Import;

/**
 * 로그인 유지 30일(POL-ACC-03)은 로그인한 세션에만 쓴다. 로그인 전 세션은 30분이고, 필요 없으면 만들지 않는다 (#430).
 *
 * <p>세션 유지 시간은 Tomcat이 정하므로 실제 서버를 띄워 Tomcat의 세션을 직접 본다. 로그인에 성공한 세션의 30일은
 * {@link LoginSuccessHandlerTests}와 {@link DevLoginTests}에서 본다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SessionTimeoutTests {

	@Autowired
	WebServerApplicationContext context;

	final HttpClient client = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();

	@Test
	void 비로그인으로_내_정보를_부르면_401이고_세션을_만들지_않는다() throws Exception {
		int before = manager().getActiveSessions();

		HttpResponse<String> response = send("/api/v1/me");

		assertThat(response.statusCode()).isEqualTo(401);
		assertThat(sessionId(response)).isEmpty();
		assertThat(manager().getActiveSessions()).isEqualTo(before);
	}

	@ParameterizedTest
	@ValueSource(strings = { "google", "kakao" })
	void 로그인을_시작만_한_세션은_30분이다(String provider) throws Exception {
		HttpResponse<String> response = send("/oauth2/authorization/" + provider);

		assertThat(response.statusCode()).isEqualTo(302);
		String id = sessionId(response).orElseThrow();
		Session session = manager().findSession(id);
		assertThat(session.getMaxInactiveInterval()).isEqualTo((int) Duration.ofMinutes(30).toSeconds());
	}

	private HttpResponse<String> send(String path) throws Exception {
		URI uri = URI.create("http://localhost:" + context.getWebServer().getPort() + path);
		return client.send(HttpRequest.newBuilder(uri).GET().build(), HttpResponse.BodyHandlers.ofString());
	}

	private static Optional<String> sessionId(HttpResponse<?> response) {
		return response.headers()
			.allValues("Set-Cookie")
			.stream()
			.filter(cookie -> cookie.startsWith("JSESSIONID="))
			.map(cookie -> cookie.substring("JSESSIONID=".length()).split(";", 2)[0])
			.findFirst();
	}

	private Manager manager() {
		TomcatWebServer server = (TomcatWebServer) context.getWebServer();
		Context webapp = (Context) server.getTomcat().getHost().findChildren()[0];
		return webapp.getManager();
	}

}
