package com.pokeletter.publicletter;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** 6시간 구간은 JVM 시간대와 상관없이 KST 0·6·12·18시에 나뉜다 (#174). CI는 UTC JVM에서도 돌린다 */
class LetterWindowTests {

	@ParameterizedTest
	@CsvSource({
			"2026-12-20T00:00:00+09:00, 2026-12-20T00:00:00+09:00, 2026-12-20T06:00:00+09:00",
			"2026-12-20T05:59:59+09:00, 2026-12-20T00:00:00+09:00, 2026-12-20T06:00:00+09:00",
			"2026-12-20T06:00:00+09:00, 2026-12-20T06:00:00+09:00, 2026-12-20T12:00:00+09:00",
			"2026-12-20T15:00:00+09:00, 2026-12-20T12:00:00+09:00, 2026-12-20T18:00:00+09:00",
			"2026-12-20T23:59:59+09:00, 2026-12-20T18:00:00+09:00, 2026-12-21T00:00:00+09:00",
			// UTC 15:00 = KST 다음 날 00:00
			"2026-12-20T15:00:00Z, 2026-12-21T00:00:00+09:00, 2026-12-21T06:00:00+09:00" })
	void 지금이_든_구간의_시작과_끝(String now, String start, String end) {
		LetterWindow window = LetterWindow.containing(OffsetDateTime.parse(now).toInstant());

		assertThat(window.start()).isEqualTo(OffsetDateTime.parse(start).toInstant());
		assertThat(window.end()).isEqualTo(OffsetDateTime.parse(end).toInstant());
	}

	@ParameterizedTest
	@CsvSource({ "2026-12-20T15:00:00+09:00, 2026-12-20T06:00:00+09:00, 2026-12-20T12:00:00+09:00",
			"2026-12-21T03:00:00+09:00, 2026-12-20T18:00:00+09:00, 2026-12-21T00:00:00+09:00" })
	void 바로_앞_구간(String now, String start, String end) {
		LetterWindow previous = LetterWindow.containing(OffsetDateTime.parse(now).toInstant()).previous();

		assertThat(previous.start()).isEqualTo(OffsetDateTime.parse(start).toInstant());
		assertThat(previous.end()).isEqualTo(OffsetDateTime.parse(end).toInstant());
	}

}
