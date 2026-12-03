package com.pokeletter.global.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 현재 시각은 이 {@link Clock}으로 얻는다. 테스트에서 시각을 고정할 수 있다 (공개 시각 판단 등).
 *
 * <p>시간대는 KST다. 하루 한도의 "오늘"처럼 날짜를 셀 때 이 시계의 시간대를 쓴다 (TD-13, TD-27).
 */
@Configuration
class ClockConfig {

	@Bean
	Clock clock() {
		return Clock.system(ZoneId.of("Asia/Seoul"));
	}

}
