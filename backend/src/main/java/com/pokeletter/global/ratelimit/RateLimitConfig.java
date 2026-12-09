package com.pokeletter.global.ratelimit;

import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** 기능별 횟수 제한. 수치는 POL-ABU-01 (A-06). */
@Configuration
class RateLimitConfig {

	/** 개인 트리 익명 메시지 보내기: IP당 1분 5회, 1시간 30회. {@code 422} 거부도 센다 (POL-FLT-07). */
	@Bean
	RateLimiter messageRateLimiter() {
		return new RateLimiter(List.of(new RateLimiter.Limit(5, Duration.ofMinutes(1)),
				new RateLimiter.Limit(30, Duration.ofHours(1))));
	}

	/** 유나이트 작별 편지 쓰기: 개인 트리 메시지와 같은 수치, 카운터는 따로 센다 (TD-29). */
	@Bean
	RateLimiter uniteLetterRateLimiter() {
		return new RateLimiter(List.of(new RateLimiter.Limit(5, Duration.ofMinutes(1)),
				new RateLimiter.Limit(30, Duration.ofHours(1))));
	}

}
