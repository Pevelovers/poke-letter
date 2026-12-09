package com.pokeletter.tree;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

/** FE index.html 받기와 캐시 (#87). */
class FeIndexHtmlTests {

	private static final ShareProperties PROPERTIES = new ShareProperties("http://web:8081/index.html",
			Duration.ofMinutes(5), Duration.ofSeconds(30), Duration.ofSeconds(2));

	private static final String V1 = "<html><head><title>v1</title></head><body></body></html>";

	private static final String V2 = "<html><head><title>v2</title></head><body></body></html>";

	private final AtomicLong now = new AtomicLong(1_000L);

	private final AtomicInteger calls = new AtomicInteger();

	/** 차례대로 돌려줄 응답. {@code null}이면 실패(예외)다. */
	private final Deque<String> responses = new ArrayDeque<>();

	private final FeIndexHtml feIndexHtml = new FeIndexHtml(() -> {
		calls.incrementAndGet();
		String next = responses.isEmpty() ? null : responses.poll();
		if (next == null || next.equals("FAIL")) {
			throw new IllegalStateException("연결 거부");
		}
		return next;
	}, PROPERTIES, now::get);

	@Test
	void 처음_필요할_때_받고_캐시_시간_안에는_다시_받지_않는다() {
		responses.add(V1);

		assertThat(feIndexHtml.get()).isEqualTo(V1);
		after(Duration.ofMinutes(4));
		assertThat(feIndexHtml.get()).isEqualTo(V1);

		assertThat(calls).hasValue(1);
	}

	@Test
	void 캐시_시간이_지나면_다시_받아_FE_재배포를_따라간다() {
		responses.add(V1);
		responses.add(V2);
		feIndexHtml.get();

		after(Duration.ofMinutes(5));

		assertThat(feIndexHtml.get()).isEqualTo(V2);
		assertThat(calls).hasValue(2);
	}

	@Test
	void 한_번도_받지_못했으면_기본_HTML을_쓴다() {
		responses.add("FAIL");

		assertThat(feIndexHtml.get()).isEqualTo(SharePageController.DEFAULT_TEMPLATE);
	}

	@Test
	void 다시_받기에_실패하면_마지막으로_받은_내용을_쓴다() {
		responses.add(V1);
		responses.add("FAIL");
		feIndexHtml.get();
		after(Duration.ofMinutes(5));

		assertThat(feIndexHtml.get()).isEqualTo(V1);
	}

	@Test
	void 실패한_뒤에는_잠시_다시_시도하지_않는다() {
		responses.add("FAIL");
		responses.add(V1);
		feIndexHtml.get();

		after(Duration.ofSeconds(29));
		assertThat(feIndexHtml.get()).isEqualTo(SharePageController.DEFAULT_TEMPLATE);
		assertThat(calls).hasValue(1);

		after(Duration.ofSeconds(1));
		assertThat(feIndexHtml.get()).isEqualTo(V1);
		assertThat(calls).hasValue(2);
	}

	@Test
	void head가_없는_응답은_index_html이_아니라고_보고_쓰지_않는다() {
		responses.add("Bad Gateway");

		assertThat(feIndexHtml.get()).isEqualTo(SharePageController.DEFAULT_TEMPLATE);
	}

	@Test
	void 기본_HTML에도_메타_태그를_끼울_수_있다() {
		String html = SharePageController.render(SharePageController.DEFAULT_TEMPLATE, "PokéLetter", "설명",
				"http://localhost/og/default.png");

		assertThat(html).contains("<meta property=\"og:title\" content=\"PokéLetter\" />");
	}

	private void after(Duration duration) {
		now.addAndGet(duration.toNanos());
	}

}
