package com.pokeletter.tree;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;

/** 공유 링크 HTML 만들기: FE index.html의 기본 미리보기 태그를 트리별 태그로 대체한다 (#267). */
class SharePageRenderTests {

	/** FE가 기본(랜딩) 미리보기용으로 넣어 둔 태그가 있는 index.html. */
	private static final String INDEX_WITH_DEFAULT_PREVIEW = """
			<!doctype html>
			<html lang="ko">
			  <head>
			    <meta charset="UTF-8" />
			    <title>PokéLetter</title>
			    <meta name="description" content="기본 설명" />
			    <meta property="og:type" content="website" />
			    <meta property="og:site_name" content="PokéLetter" />
			    <meta property="og:title" content="기본 제목" />
			    <meta property="og:description" content="기본 설명" />
			    <meta property="og:image" content="https://example.com/default.jpg" />
			    <meta property="og:image:width" content="800" />
			    <meta property="og:image:height" content="400" />
			    <meta property="og:locale" content="ko_KR" />
			    <meta name="twitter:card" content="summary_large_image" />
			  </head>
			  <body><div id="root"></div></body>
			</html>
			""";

	private static String render(String indexHtml) {
		return SharePageController.render(indexHtml, "지우 의 트리에 메시지를 남겨 주세요",
				"PokéLetter — 키우미집에서 맞이하는 크리스마스 · 12월 25일에 열려요", "https://site.test/art-temp/og-image.jpg");
	}

	private static int count(String html, String text) {
		return html.split(java.util.regex.Pattern.quote(text), -1).length - 1;
	}

	@Test
	void FE의_기본_미리보기_태그를_지우고_트리별_태그_한_벌만_남긴다() {
		String html = render(INDEX_WITH_DEFAULT_PREVIEW);

		assertThat(html).doesNotContain("기본 제목").doesNotContain("기본 설명").doesNotContain("default.jpg");
		for (String key : new String[] { "property=\"og:title\"", "property=\"og:description\"",
				"property=\"og:image\"", "property=\"og:image:width\"", "property=\"og:image:height\"",
				"property=\"og:type\"", "property=\"og:site_name\"", "property=\"og:locale\"",
				"name=\"twitter:card\"", "name=\"description\"" }) {
			assertThat(count(html, key)).as(key).isEqualTo(1);
		}
		assertThat(html)
			.contains("<meta property=\"og:title\" content=\"지우 의 트리에 메시지를 남겨 주세요\" />")
			.contains("<meta property=\"og:image\" content=\"https://site.test/art-temp/og-image.jpg\" />")
			.contains("<meta property=\"og:image:width\" content=\"800\" />")
			.contains("<meta property=\"og:image:height\" content=\"400\" />")
			.contains("<meta name=\"twitter:card\" content=\"summary_large_image\" />")
			.contains("<title>지우 의 트리에 메시지를 남겨 주세요</title>")
			.contains("<div id=\"root\"></div>");
		assertThat(html.indexOf("og:title")).isLessThan(html.indexOf("</head>"));
	}

	@Test
	void 설명에는_서비스_이름과_부제가_들어간다() {
		String html = render(INDEX_WITH_DEFAULT_PREVIEW);

		assertThat(html).contains("<meta property=\"og:description\" content=\"PokéLetter — 키우미집에서 맞이하는 크리스마스 · 12월 25일에 열려요\" />")
			.contains("<meta name=\"description\" content=\"PokéLetter — 키우미집에서 맞이하는 크리스마스 · 12월 25일에 열려요\" />");
		assertThat(SharePageController.DEFAULT_TITLE).isEqualTo("PokéLetter — 키우미집에서 맞이하는 크리스마스");
	}

	@Test
	void 미리보기_태그가_없는_index_html에도_한_벌만_들어간다() {
		String html = render("<html><head><title>x</title></head><body></body></html>");

		assertThat(count(html, "property=\"og:title\"")).isEqualTo(1);
		assertThat(count(html, "name=\"description\"")).isEqualTo(1);
	}

	@Test
	void 값은_HTML_이스케이프하고_태그를_깨지_못한다() {
		String html = SharePageController.render(INDEX_WITH_DEFAULT_PREVIEW, "<b>\"&'</b>", "<i>설명</i>",
				"https://site.test/a.jpg?x=1&y=2");

		assertThat(html).contains("content=\"&lt;b&gt;&quot;&amp;&#39;&lt;/b&gt;\"")
			.contains("content=\"&lt;i&gt;설명&lt;/i&gt;\"")
			.contains("content=\"https://site.test/a.jpg?x=1&amp;y=2\"")
			.doesNotContain("<b>")
			.doesNotContain("<i>");
	}

	@Test
	void 실제_FE_index_html에서도_태그가_한_벌만_남는다() throws IOException {
		// 테스트는 backend/에서 실행되므로 FE 파일은 ../frontend/index.html이다. FE가 기본 태그를 추가해도 깨지지 않아야 한다
		Path path = Path.of("..", "frontend", "index.html");
		String indexHtml = Files.readString(path, StandardCharsets.UTF_8);

		String html = render(indexHtml);

		for (String key : new String[] { "property=\"og:title\"", "property=\"og:description\"",
				"property=\"og:image\"", "name=\"twitter:card\"", "name=\"description\"" }) {
			assertThat(count(html, key)).as(key).isEqualTo(1);
		}
		assertThat(html).contains("지우 의 트리에 메시지를 남겨 주세요").contains("<div id=\"root\"></div>");
	}

}
