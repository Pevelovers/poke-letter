package com.pokeletter.global.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * API 문서 정보. 문서는 {@code dev} 프로필에서만 열린다 ({@code application-dev.yml}).
 *
 * <p>로그인이 필요한 API는 세션 쿠키로, 로그인이 필요한 POST·DELETE는 CSRF 헤더로 보호한다. Swagger UI는 같은 출처라
 * 로그인 후 세션 쿠키가 자동으로 붙고, CSRF 헤더도 {@code XSRF-TOKEN} 쿠키에서 읽어 자동으로 보낸다.
 */
@Configuration
public class OpenApiConfig {

	@Bean
	OpenAPI openApi() {
		return new OpenAPI()
			.info(new Info().title("PokeLetter API")
				.version("v1")
				.description("""
						계약 문서: docs/api/api-spec.md

						로그인이 필요한 API를 시험하려면 먼저 같은 브라우저에서 로그인한다.
						dev 프로필에서는 POST /dev/login?provider=GOOGLE&id=tester 로 바로 로그인할 수 있다.
						"""))
			.components(new Components()
				.addSecuritySchemes("session",
						new SecurityScheme().type(SecurityScheme.Type.APIKEY)
							.in(SecurityScheme.In.COOKIE)
							.name("JSESSIONID")
							.description("OAuth 로그인 후 발급되는 세션 쿠키"))
				.addSecuritySchemes("csrf",
						new SecurityScheme().type(SecurityScheme.Type.APIKEY)
							.in(SecurityScheme.In.HEADER)
							.name("X-XSRF-TOKEN")
							.description("로그인이 필요한 POST·DELETE에 필요. 값은 XSRF-TOKEN 쿠키에서 읽는다")));
	}

}
