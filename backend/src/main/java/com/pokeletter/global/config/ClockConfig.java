package com.pokeletter.global.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** 현재 시각은 이 {@link Clock}으로 얻는다. 테스트에서 시각을 고정할 수 있다 (공개 시각 판단 등). */
@Configuration
class ClockConfig {

	@Bean
	Clock clock() {
		return Clock.systemUTC();
	}

}
