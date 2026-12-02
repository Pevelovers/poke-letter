package com.pokeletter.ball;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.character.CharacterPack;
import com.pokeletter.global.config.ListCache;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "캐릭터")
@RestController
@RequestMapping("/api/v1/balls")
class BallController {

	private final BallRepository ballRepository;

	private final AppProperties appProperties;

	BallController(BallRepository ballRepository, AppProperties appProperties) {
		this.ballRepository = ballRepository;
		this.appProperties = appProperties;
	}

	@Operation(summary = "볼 목록",
			description = "장식용 볼 전체. 볼 선택기와 트리 화면에서 쓴다. 로그인 없이 부를 수 있다. "
					+ "Cache-Control: public, max-age=86400과 ETag를 붙인다. 대체 팩(ornament)은 아직 빈 목록이다 (#74)")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "304", description = "If-None-Match의 ETag와 같음")
	@GetMapping
	@Transactional(readOnly = true)
	ResponseEntity<BallsResponse> balls() {
		CharacterPack pack = appProperties.characterPack();
		// 볼도 공식 디자인이라 대체 팩에서는 크리스마스 볼로 바꿔야 한다 (POL-IP-02). 아직 없으므로 빈 목록 (#74)
		List<BallsResponse.Item> items = pack == CharacterPack.POKEMON
				? ballRepository.findAllByActiveTrueOrderBySortOrder().stream().map(BallsResponse.Item::from).toList()
				: List.of();
		return ResponseEntity.ok().cacheControl(ListCache.CONTROL).body(new BallsResponse(pack.id(), items));
	}

}
