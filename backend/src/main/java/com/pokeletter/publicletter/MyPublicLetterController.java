package com.pokeletter.publicletter;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.publicletter.PokemonTreeDtos.MyLettersView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "포켓몬 트리", description = "포켓몬 공용 트리 목록·보기·편지 열기·편지 쓰기")
@RestController
class MyPublicLetterController {

	private final PokemonTreeService pokemonTreeService;

	MyPublicLetterController(PokemonTreeService pokemonTreeService) {
		this.pokemonTreeService = pokemonTreeService;
	}

	@Operation(summary = "내가 보낸 포켓몬 편지",
			description = "로그인 필요. 내가 쓴 포켓몬 편지를 최근 것부터 10통씩 준다 (#406). 숨긴 편지는 없고, 나만 보기 설정과 상관없이 "
					+ "모두 준다. 편지 열기와 같이 공개 전에는 403. Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "400", description = "page가 음수 (INVALID_INPUT)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "공개 전 (NOT_REVEALED)")
	@GetMapping("/api/v1/me/public-letters")
	ResponseEntity<MyLettersView> mine(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "페이지, 0부터") @RequestParam(defaultValue = "0") @Min(value = 0,
					message = "0 이상이어야 해요.") int page) {
		return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(pokemonTreeService.mine(principal.userId(), page));
	}

}
