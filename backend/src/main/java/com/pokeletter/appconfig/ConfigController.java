package com.pokeletter.appconfig;

import com.pokeletter.auth.AuthProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "설정", description = "FE가 시작할 때 부르는 앱 설정")
@RestController
@RequestMapping("/api/v1/config")
class ConfigController {

	/** 응답 시각의 오프셋. 서비스 기준 시간대는 한국 시간이다 */
	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final AppProperties appProperties;

	private final AuthProperties authProperties;

	private final Clock clock;

	ConfigController(AppProperties appProperties, AuthProperties authProperties, Clock clock) {
		this.appProperties = appProperties;
		this.authProperties = authProperties;
		this.clock = clock;
	}

	@Operation(summary = "앱 설정", description = "공개 시각, 서버 시각, 켜진 로그인 제공자, 캐릭터 팩, 공지, 유나이트 접수 마감 시각. 로그인 없이 부를 수 있다")
	@ApiResponse(responseCode = "200", description = "성공")
	@GetMapping
	ConfigResponse config() {
		return new ConfigResponse(format(appProperties.revealAt()), format(OffsetDateTime.now(clock)),
				authProperties.enabledProviderIds(), appProperties.characterPack().id(), appProperties.noticeOrNull(),
				format(appProperties.uniteCloseAt()));
	}

	private static String format(OffsetDateTime time) {
		return time.atZoneSameInstant(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

}
