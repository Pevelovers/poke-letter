package com.pokeletter.global.config;

import java.time.Duration;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

/**
 * 거의 바뀌지 않는 캐릭터·볼·유나이트 포켓몬 목록의 HTTP 캐시. 브라우저는 하루 동안 다시 묻지 않고, 그 뒤에는 ETag로 바뀌었는지만
 * 확인한다 (바뀌지 않았으면 본문 없이 304).
 *
 * <p>이 필터는 304를 줄 때도 응답을 끝까지 만든 뒤 해시를 비교한다. 그래서 캐릭터·볼 목록은 서버 메모리에도 두어 재검증 요청이
 * DB를 읽지 않게 한다 ({@code CharacterListService}, {@code BallListService}, #31).
 */
@Configuration
public class ListCache {

	public static final CacheControl CONTROL = CacheControl.maxAge(Duration.ofDays(1)).cachePublic();

	@Bean
	FilterRegistrationBean<ShallowEtagHeaderFilter> listEtagFilter() {
		FilterRegistrationBean<ShallowEtagHeaderFilter> registration = new FilterRegistrationBean<>(
				new ShallowEtagHeaderFilter());
		registration.addUrlPatterns("/api/v1/characters", "/api/v1/balls", "/api/v1/unite-characters");
		return registration;
	}

}
