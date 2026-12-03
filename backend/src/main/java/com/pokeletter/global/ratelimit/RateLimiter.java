package com.pokeletter.global.ratelimit;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import io.github.bucket4j.TimeMeter;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 요청 IP 기준 횟수 제한 (POL-ABU-01, 02). 서버가 한 대라 서버 메모리에서 센다.
 *
 * <p>IP는 메모리의 카운터 키로만 쓰고 DB·로그에 남기지 않는다. 마지막 요청 뒤 가장 긴 제한 구간이 지난 카운터는 지운다. 서버를
 * 다시 시작하면 카운터가 초기화된다.
 *
 * <p>기능마다 인스턴스를 따로 만들어 카운터를 따로 센다 (예: 개인 트리 메시지, 유나이트 편지 TD-29).
 */
public class RateLimiter {

	private static final long SWEEP_INTERVAL_NANOS = TimeUnit.MINUTES.toNanos(10);

	private final List<Limit> limits;

	private final long idleNanos;

	private final TimeMeter timeMeter;

	private final Map<String, Entry> buckets = new ConcurrentHashMap<>();

	private final AtomicLong lastSweep;

	public RateLimiter(List<Limit> limits) {
		this(limits, TimeMeter.SYSTEM_NANOTIME);
	}

	RateLimiter(List<Limit> limits, TimeMeter timeMeter) {
		if (limits.isEmpty()) {
			throw new IllegalArgumentException("제한이 하나 이상 있어야 한다");
		}
		this.limits = List.copyOf(limits);
		this.idleNanos = limits.stream().mapToLong(limit -> limit.period().toNanos()).max().orElseThrow();
		this.timeMeter = timeMeter;
		this.lastSweep = new AtomicLong(timeMeter.currentTimeNanos());
	}

	/**
	 * 한 번 센다. 넘으면 {@code 429 TOO_MANY_REQUESTS}와 다시 보낼 수 있을 때까지의 초를 던진다. 거절된 요청은 세지
	 * 않는다.
	 */
	public void consume(String ip) {
		long now = timeMeter.currentTimeNanos();
		sweepIfDue(now);
		Entry entry = buckets.computeIfAbsent(ip, key -> new Entry(newBucket()));
		entry.lastAccess = now;
		ConsumptionProbe probe = entry.bucket.tryConsumeAndReturnRemaining(1);
		if (!probe.isConsumed()) {
			long seconds = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill() + 999_999_999));
			throw new TooManyRequestsException(seconds);
		}
	}

	int size() {
		return buckets.size();
	}

	private Bucket newBucket() {
		var builder = Bucket.builder().withCustomTimePrecision(timeMeter);
		for (Limit limit : limits) {
			builder.addLimit(Bandwidth.builder()
				.capacity(limit.count())
				.refillIntervally(limit.count(), limit.period())
				.build());
		}
		return builder.build();
	}

	private void sweepIfDue(long now) {
		long last = lastSweep.get();
		if (now - last < SWEEP_INTERVAL_NANOS || !lastSweep.compareAndSet(last, now)) {
			return;
		}
		buckets.values().removeIf(entry -> now - entry.lastAccess >= idleNanos);
	}

	/** {@code period} 동안 {@code count}번까지. */
	public record Limit(int count, Duration period) {
	}

	private static final class Entry {

		private final Bucket bucket;

		private volatile long lastAccess;

		private Entry(Bucket bucket) {
			this.bucket = bucket;
		}

	}

}
