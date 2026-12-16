package com.pokeletter.publicletter;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "랜딩", description = "랜딩 인기 포켓몬 트리")
@RestController
class LandingController {

	private final LandingService landingService;

	LandingController(LandingService landingService) {
		this.landingService = landingService;
	}

	@Operation(summary = "랜딩 인기 트리",
			description = "누구나. 방금 끝난 3시간 구간(KST 0·3·6·9·12·15·18·21시 시작)에서 보이는 편지를 가장 많이 받은 포켓몬 트리. "
					+ "그 구간에 편지가 없으면 누적 1등(basis=ALL_TIME, from·to는 null). 공동 1등은 누적 편지 수로 가르고, "
					+ "그래도 같으면 요청마다 무작위. 구간마다 한 번 세어 다음 구간까지 고정한다. "
					+ "트리가 하나도 없으면 popular=null (POL-LND-01·02, #111)")
	@ApiResponse(responseCode = "200", description = "인기 트리 또는 popular=null")
	@GetMapping("/api/v1/landing")
	LandingDtos.LandingResponse landing() {
		return landingService.landing();
	}

}
