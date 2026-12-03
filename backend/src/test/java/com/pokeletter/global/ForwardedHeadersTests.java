package com.pokeletter.global;

import static org.assertj.core.api.Assertions.assertThat;

import com.pokeletter.TestcontainersConfiguration;
import java.util.Arrays;
import org.apache.catalina.valves.RemoteIpValve;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.tomcat.TomcatWebServer;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.annotation.Import;

/**
 * 사용자 IP(Rate Limit, POL-ABU-01)와 https 콜백 주소는 Tomcat RemoteIpValve가 X-Forwarded-* 헤더로 정한다. 헤더는 내부
 * 주소(Caddy)에서 온 요청일 때만 믿는다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ForwardedHeadersTests {

	@Autowired
	WebServerApplicationContext context;

	@Test
	void 내부_주소에서_온_X_Forwarded_헤더만_믿는다() {
		TomcatWebServer server = (TomcatWebServer) context.getWebServer();
		RemoteIpValve valve = Arrays.stream(server.getTomcat().getEngine().getPipeline().getValves())
			.filter(RemoteIpValve.class::isInstance)
			.map(RemoteIpValve.class::cast)
			.findFirst()
			.orElseThrow();

		assertThat(valve.getRemoteIpHeader()).isEqualToIgnoringCase("X-Forwarded-For");
		assertThat(valve.getProtocolHeader()).isEqualToIgnoringCase("X-Forwarded-Proto");
		// Docker 내부망(172.16/12)의 Caddy는 믿고, 바깥 주소는 믿지 않는다
		assertThat(valve.getInternalProxies()).contains("172.16.0.0/12", "127.0.0.0/8")
			.doesNotContain("0.0.0.0/0");
	}

}
