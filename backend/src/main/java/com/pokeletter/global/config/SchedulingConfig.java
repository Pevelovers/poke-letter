package com.pokeletter.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** 정해진 시각에 도는 작업 (탈퇴 계정 삭제 등). 서버가 한 대라 중복 실행을 막는 잠금은 두지 않는다. */
@Configuration
@EnableScheduling
class SchedulingConfig {

}
