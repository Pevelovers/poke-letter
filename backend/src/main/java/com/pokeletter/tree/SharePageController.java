package com.pokeletter.tree;

import com.pokeletter.appconfig.AppProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.springframework.web.util.HtmlUtils;

/**
 * 공유 링크 HTML (F-TRE-08). 메신저 미리보기 봇은 JavaScript를 실행하지 않으므로 서버가 트리별 Open Graph 메타 태그를
 * 채워 돌려준다.
 *
 * <p>FE의 실제 {@code index.html}을 web 컨테이너에서 받아 메타 태그를 끼운다 ({@link FeIndexHtml}, #87). 사람이 열면
 * 그대로 SPA가 뜬다. 받지 못하면 메타 태그만 든 최소 HTML을 쓴다.
 */
@Tag(name = "트리")
@RestController
class SharePageController {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private static final DateTimeFormatter REVEAL_DATE = DateTimeFormatter.ofPattern("M월 d일", Locale.KOREAN);

	/** FE {@code index.html}을 한 번도 받지 못했을 때 쓰는 최소 HTML. */
	static final String DEFAULT_TEMPLATE = """
			<!doctype html>
			<html lang="ko">
			  <head>
			    <meta charset="UTF-8" />
			    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
			    <title>PokéLetter</title>
			  </head>
			  <body>
			    <div id="root"></div>
			  </body>
			</html>
			""";

	private static final String SERVICE_NAME = "PokéLetter";

	/** 서비스 부제. FE {@code strings.subtitle}과 같은 문구다 (앞의 "— "는 뺀다). */
	private static final String SUBTITLE = "키우미집에서 맞이하는 크리스마스";

	/** 트리 주인을 모를 때(없는 트리) 쓰는 제목. FE 기본 미리보기({@code index.html})와 같다. */
	static final String DEFAULT_TITLE = SERVICE_NAME + " — " + SUBTITLE;

	/**
	 * 미리보기 이미지 경로. 게임 그래픽이 들어 있어 저장소에 넣지 않고 서버 폴더({@code /srv-art})에서
	 * {@code /art-temp/*}로 내려준다 (Caddyfile). 800×400 JPEG다.
	 */
	static final String IMAGE_PATH = "/art-temp/og-image.jpg";

	private static final String IMAGE_WIDTH = "800";

	private static final String IMAGE_HEIGHT = "400";

	/**
	 * FE {@code index.html}에 이미 있는 미리보기용 메타 태그({@code og:*}, {@code twitter:*}, {@code description}).
	 * 끼워 넣기 전에 지워 태그가 한 벌만 남게 한다. FE는 {@code <meta 속성="값" content="값" />} 순서로 쓴다.
	 */
	private static final Pattern EXISTING_PREVIEW_META = Pattern
		.compile("[ \\t]*<meta\\s+(?:property=\"og:[^\"]*\"|name=\"(?:twitter:[^\"]*|description)\")"
				+ "\\s+content=\"[^\"]*\"\\s*/?>[ \\t]*\\R?");

	private final TreeService treeService;

	private final AppProperties appProperties;

	private final FeIndexHtml feIndexHtml;

	SharePageController(TreeService treeService, AppProperties appProperties, FeIndexHtml feIndexHtml) {
		this.treeService = treeService;
		this.appProperties = appProperties;
		this.feIndexHtml = feIndexHtml;
	}

	@Operation(summary = "공유 링크 HTML",
			description = "JSON API가 아니다. FE index.html에 트리 주인 닉네임을 HTML 이스케이프해 넣은 og:title 등 메타 태그를 끼워 돌려준다. "
					+ "없는 트리면 공통 메타 태그로 돌려주고 화면(SPA)이 \"트리를 찾을 수 없어요\"를 보여 준다. 로그인 없이 부를 수 있다")
	@ApiResponse(responseCode = "200", description = "HTML")
	@GetMapping(path = "/t/{treeId}", produces = "text/html;charset=UTF-8")
	String sharePage(@PathVariable String treeId) {
		String title = treeService.ownerNickname(treeId)
			.map(nickname -> nickname + " 의 트리에 메시지를 남겨 주세요")
			.orElse(DEFAULT_TITLE);
		String description = DEFAULT_TITLE + " · "
				+ appProperties.revealAt().atZoneSameInstant(KST).format(REVEAL_DATE) + "에 열려요";
		String baseUrl = ServletUriComponentsBuilder.fromCurrentContextPath().toUriString();
		return render(feIndexHtml.get(), title, description, baseUrl + IMAGE_PATH);
	}

	/**
	 * {@code <title>}을 바꾸고 {@code </head>} 앞에 미리보기 메타 태그를 넣는다. FE {@code index.html}에 이미 있는
	 * 미리보기 태그는 먼저 지워 한 벌만 남긴다 (먼저 나온 기본 제목이 트리별 제목을 이기지 않게). 값은 모두 HTML 이스케이프한다.
	 */
	static String render(String indexHtml, String title, String description, String imageUrl) {
		String escapedTitle = escape(title);
		String escapedDescription = escape(description);
		String tags = meta("og:type", "website") + meta("og:site_name", escape(SERVICE_NAME))
				+ meta("og:title", escapedTitle) + meta("og:description", escapedDescription)
				+ meta("og:image", escape(imageUrl)) + meta("og:image:width", IMAGE_WIDTH)
				+ meta("og:image:height", IMAGE_HEIGHT) + meta("og:locale", "ko_KR")
				+ metaName("twitter:card", "summary_large_image") + metaName("description", escapedDescription);
		return EXISTING_PREVIEW_META.matcher(indexHtml)
			.replaceAll("")
			.replaceFirst("<title>[^<]*</title>", "<title>" + escapeReplacement(escapedTitle) + "</title>")
			.replaceFirst("</head>", escapeReplacement(tags) + "</head>");
	}

	/** {@code < > " & '}만 바꾼다. 응답이 UTF-8이라 한글·{@code é}는 그대로 둔다. */
	private static String escape(String text) {
		return HtmlUtils.htmlEscape(text, StandardCharsets.UTF_8.name());
	}

	private static String meta(String property, String escapedContent) {
		return "  <meta property=\"" + property + "\" content=\"" + escapedContent + "\" />\n  ";
	}

	private static String metaName(String name, String escapedContent) {
		return "  <meta name=\"" + name + "\" content=\"" + escapedContent + "\" />\n  ";
	}

	/** {@link String#replaceFirst}의 치환 문자열에서 {@code $}와 {@code \}를 글자 그대로 쓴다. */
	private static String escapeReplacement(String text) {
		return Matcher.quoteReplacement(text);
	}

}
