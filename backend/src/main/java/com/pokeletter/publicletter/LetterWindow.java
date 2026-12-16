package com.pokeletter.publicletter;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;

/**
 * 공용 편지 한도와 랜딩 인기 순위가 함께 쓰는 3시간 구간 (POL-PUB-05, POL-LND-01, 2026-12-16 #272, 이전: 6시간 #174).
 *
 * <p>구간은 KST 0·3·6·9·12·15·18·21시에 시작한다. 한국은 일광 절약 시간이 없어 구간 길이는 늘 3시간이다.
 *
 * @param start 구간 시작 (포함)
 * @param end 구간 끝 = 다음 구간 시작 (제외). 한도가 다시 채워지는 시각
 */
public record LetterWindow(Instant start, Instant end) {

	public static final Duration LENGTH = Duration.ofHours(3);

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	/** {@code now}가 들어 있는 구간 */
	public static LetterWindow containing(Instant now) {
		ZonedDateTime kst = now.atZone(KST);
		ZonedDateTime start = kst.truncatedTo(ChronoUnit.DAYS).withHour(kst.getHour() / 3 * 3);
		return new LetterWindow(start.toInstant(), start.plus(LENGTH).toInstant());
	}

	/** 바로 앞 구간 (랜딩 순위는 방금 끝난 구간을 센다) */
	public LetterWindow previous() {
		return new LetterWindow(start.minus(LENGTH), start);
	}

}
