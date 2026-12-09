package com.pokeletter.tree;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 공유 링크 HTML 설정 (F-TRE-08, #87).
 *
 * @param feIndexUrl FE {@code index.html}을 받을 내부 주소. web 컨테이너(Caddy)의 내부 전용 포트다 (#88)
 * @param cacheTtl 받은 {@code index.html}을 다시 받기 전까지 쓰는 시간. FE를 다시 배포하면 이 시간 안에 따라간다
 * @param retryAfterFailure 받기에 실패한 뒤 다시 시도하기 전까지 기다리는 시간. 그동안은 대체 HTML을 쓴다
 * @param timeout 연결·응답 대기 시간
 */
@ConfigurationProperties("pokeletter.share")
public record ShareProperties(String feIndexUrl, Duration cacheTtl, Duration retryAfterFailure, Duration timeout) {
}
