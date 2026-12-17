package com.pokeletter.ball;

import com.pokeletter.global.config.ListCache;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "캐릭터")
@RestController
@RequestMapping("/api/v1/balls")
class BallController {

	private final BallListService ballListService;

	BallController(BallListService ballListService) {
		this.ballListService = ballListService;
	}

	@Operation(summary = "볼 목록",
			description = "장식용 볼 전체. 볼 선택기와 트리 화면에서 쓴다. 로그인 없이 부를 수 있다. "
					+ "Cache-Control: public, max-age=86400과 ETag를 붙인다. 서버는 목록을 메모리에 두므로 시드를 바꾸면 "
					+ "앱을 다시 시작해야 반영된다 (#31). 대체 팩(ornament)은 아직 빈 목록이다 (#74)")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "304", description = "If-None-Match의 ETag와 같음")
	@GetMapping
	ResponseEntity<BallsResponse> balls() {
		return ResponseEntity.ok().cacheControl(ListCache.CONTROL).body(ballListService.balls());
	}

}
