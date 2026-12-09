package com.pokeletter.tree;

import java.net.http.HttpClient;
import java.util.function.LongSupplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * 공유 링크 HTML에 쓸 FE {@code index.html} (#87, 2026-12-02 결정: app이 web 컨테이너에서 내부 HTTP로 받아 메모리에
 * 둔다).
 *
 * <ul>
 * <li>처음 필요할 때 받고, {@code cacheTtl}이 지나면 다시 받아 FE 재배포를 따라간다
 * <li>받기에 실패하면 마지막으로 받은 내용을, 그것도 없으면 {@link SharePageController#DEFAULT_TEMPLATE}을 쓴다. 실패한
 * 뒤에는 {@code retryAfterFailure} 동안 다시 시도하지 않아 요청마다 기다리지 않게 한다
 * <li>{@code </head>}가 없는 응답은 index.html이 아니라고 보고 실패로 친다
 * </ul>
 *
 * <p>캐시 시각은 업무 시각이 아니라 경과 시간이므로 {@code Clock} 대신 {@link System#nanoTime()}으로 잰다.
 */
@Component
class FeIndexHtml {

	private static final Logger log = LoggerFactory.getLogger(FeIndexHtml.class);

	/** FE {@code index.html}을 가져오는 방법. 테스트에서 바꿔 끼운다. */
	@FunctionalInterface
	interface Fetcher {

		String fetch() throws Exception;

	}

	private final Fetcher fetcher;

	private final long cacheTtlNanos;

	private final long retryAfterFailureNanos;

	private final LongSupplier nanoTime;

	/** 마지막으로 받은 index.html. 한 번도 못 받았으면 {@code null}. */
	private volatile String cached;

	/** 이 시각({@code nanoTime})이 지나면 다시 받는다. 0이면 아직 받은 적이 없다. */
	private volatile long refreshAt;

	private volatile boolean loaded;

	@Autowired
	FeIndexHtml(ShareProperties properties) {
		this(restFetcher(properties), properties, System::nanoTime);
	}

	FeIndexHtml(Fetcher fetcher, ShareProperties properties, LongSupplier nanoTime) {
		this.fetcher = fetcher;
		this.cacheTtlNanos = properties.cacheTtl().toNanos();
		this.retryAfterFailureNanos = properties.retryAfterFailure().toNanos();
		this.nanoTime = nanoTime;
	}

	/** 메타 태그를 끼울 HTML. 실패해도 예외를 던지지 않는다. */
	String get() {
		if (loaded && nanoTime.getAsLong() - refreshAt < 0) {
			return orDefault();
		}
		synchronized (this) {
			// 기다리는 동안 다른 요청이 이미 받았으면 그 결과를 쓴다
			if (loaded && nanoTime.getAsLong() - refreshAt < 0) {
				return orDefault();
			}
			refresh();
			return orDefault();
		}
	}

	private void refresh() {
		try {
			String html = fetcher.fetch();
			if (html == null || !html.contains("</head>")) {
				throw new IllegalStateException("index.html이 아닌 응답");
			}
			cached = html;
			refreshAt = nanoTime.getAsLong() + cacheTtlNanos;
		}
		catch (Exception exception) {
			log.warn("FE index.html을 받지 못해 {}을 씁니다: {}", cached == null ? "기본 HTML" : "마지막으로 받은 내용",
					exception.getMessage());
			refreshAt = nanoTime.getAsLong() + retryAfterFailureNanos;
		}
		loaded = true;
	}

	private String orDefault() {
		String html = cached;
		return html == null ? SharePageController.DEFAULT_TEMPLATE : html;
	}

	private static Fetcher restFetcher(ShareProperties properties) {
		JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
				HttpClient.newBuilder().connectTimeout(properties.timeout()).build());
		requestFactory.setReadTimeout(properties.timeout());
		RestClient client = RestClient.builder().requestFactory(requestFactory).build();
		return () -> client.get().uri(properties.feIndexUrl()).retrieve().body(String.class);
	}

}
