package com.pokeletter.publicletter;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.publicletter.PokemonTreeDtos.LetterView;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeList;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "포켓몬 트리", description = "포켓몬 공용 트리 목록·보기·편지 열기")
@RestController
@RequestMapping("/api/v1/pokemon-trees")
class PokemonTreeController {

	private final PokemonTreeService pokemonTreeService;

	PokemonTreeController(PokemonTreeService pokemonTreeService) {
		this.pokemonTreeService = pokemonTreeService;
	}

	@Operation(summary = "트리가 있는 포켓몬 목록",
			description = "누구나 부를 수 있다. 보이는 편지(숨기지 않았고 작성자가 탈퇴 유예 중이 아님)가 있는 포켓몬과 편지 수. "
					+ "편지 수 많은 순, 페이지 없이 전부. Cache-Control: public, max-age=60")
	@ApiResponse(responseCode = "200", description = "성공")
	@GetMapping
	ResponseEntity<PokemonTreeList> list() {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.maxAge(Duration.ofSeconds(60)).cachePublic())
			.body(pokemonTreeService.list());
	}

	@Operation(summary = "포켓몬 트리 보기",
			description = "누구나 부를 수 있다. 장식은 최근 편지부터 10개씩이고 편지 내용은 없다 (US-16). "
					+ "편지가 없는 포켓몬도 200이고 letterCount가 0이다 (MR-10). me는 로그인했을 때만 있다. "
					+ "로그인 여부에 따라 달라지므로 Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "400", description = "page가 음수 (INVALID_INPUT)")
	@ApiResponse(responseCode = "404", description = "없는 도감 번호 (POKEMON_NOT_FOUND)")
	@GetMapping("/{dexNo}")
	ResponseEntity<PokemonTreeView> view(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "전국도감 번호 (기본 종)") @PathVariable int dexNo,
			@Parameter(description = "장식 페이지, 0부터") @RequestParam(defaultValue = "0") @Min(value = 0,
					message = "0 이상이어야 해요.") int page) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(pokemonTreeService.view(dexNo, userId(principal), page));
	}

	@Operation(summary = "편지 열기", description = "누구나 부를 수 있다. 공개 후에만 연다 (POL-PUB-06). Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "403", description = "공개 전 (NOT_REVEALED)")
	@ApiResponse(responseCode = "404",
			description = "없거나 숨긴 편지, 작성자가 탈퇴 유예 중, 다른 트리의 편지 (LETTER_NOT_FOUND)")
	@GetMapping("/{dexNo}/letters/{letterId}")
	ResponseEntity<LetterView> open(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "전국도감 번호 (기본 종)") @PathVariable int dexNo,
			@PathVariable long letterId) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(pokemonTreeService.open(dexNo, letterId, userId(principal)));
	}

	private static Long userId(LoginPrincipal principal) {
		return principal == null ? null : principal.userId();
	}

}
