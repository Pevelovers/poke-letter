package com.pokeletter.global.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.bucket4j.TimeMeter;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;

class RateLimiterTests {

	private final ManualTime time = new ManualTime();

	private final RateLimiter limiter = new RateLimiter(
			List.of(new RateLimiter.Limit(5, Duration.ofMinutes(1)), new RateLimiter.Limit(30, Duration.ofHours(1))),
			time);

	@Test
	void 일분에_5회까지_되고_6번째는_429다() {
		consumeTimes("1.1.1.1", 5);

		assertThatThrownBy(() -> limiter.consume("1.1.1.1")).isInstanceOfSatisfying(TooManyRequestsException.class,
				exception -> assertThat(exception.retryAfterSeconds()).isEqualTo(60));
	}

	@Test
	void Retry_After는_다음_구간까지_남은_초다() {
		consumeTimes("1.1.1.1", 5);
		time.advance(Duration.ofSeconds(45));

		assertThatThrownBy(() -> limiter.consume("1.1.1.1")).isInstanceOfSatisfying(TooManyRequestsException.class,
				exception -> assertThat(exception.retryAfterSeconds()).isEqualTo(15));
	}

	@Test
	void 일분이_지나면_다시_보낼_수_있다() {
		consumeTimes("1.1.1.1", 5);
		time.advance(Duration.ofMinutes(1));

		limiter.consume("1.1.1.1");
	}

	@Test
	void 한_시간에_30회를_넘으면_429다() {
		for (int minute = 0; minute < 6; minute++) {
			consumeTimes("1.1.1.1", 5);
			time.advance(Duration.ofMinutes(1));
		}

		assertThatThrownBy(() -> limiter.consume("1.1.1.1")).isInstanceOfSatisfying(TooManyRequestsException.class,
				exception -> assertThat(exception.retryAfterSeconds()).isEqualTo(54 * 60));
	}

	@Test
	void IP마다_따로_센다() {
		consumeTimes("1.1.1.1", 5);

		limiter.consume("2.2.2.2");
	}

	@Test
	void 거절된_요청은_세지_않는다() {
		consumeTimes("1.1.1.1", 5);
		for (int i = 0; i < 10; i++) {
			assertThatThrownBy(() -> limiter.consume("1.1.1.1")).isInstanceOf(TooManyRequestsException.class);
		}
		time.advance(Duration.ofMinutes(1));

		// 거절된 10번이 한 시간 제한에 들어갔다면 5 + 10 + 5 = 20이라도 여기서는 통과해야 한다
		consumeTimes("1.1.1.1", 5);
	}

	@Test
	void 한_시간_동안_요청이_없던_IP의_카운터는_지운다() {
		limiter.consume("1.1.1.1");
		time.advance(Duration.ofMinutes(30));
		limiter.consume("2.2.2.2");
		assertThat(limiter.size()).isEqualTo(2);

		time.advance(Duration.ofMinutes(31));
		limiter.consume("3.3.3.3");

		assertThat(limiter.size()).isEqualTo(2);
	}

	private void consumeTimes(String ip, int times) {
		for (int i = 0; i < times; i++) {
			limiter.consume(ip);
		}
	}

	private static final class ManualTime implements TimeMeter {

		private long nanos = Duration.ofDays(1).toNanos();

		void advance(Duration duration) {
			nanos += duration.toNanos();
		}

		@Override
		public long currentTimeNanos() {
			return nanos;
		}

		@Override
		public boolean isWallClockBased() {
			return false;
		}

	}

}
