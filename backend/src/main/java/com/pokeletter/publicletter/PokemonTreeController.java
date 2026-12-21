package com.pokeletter.publicletter;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.publicletter.PokemonTreeDtos.LetterView;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeList;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeView;
import com.pokeletter.publicletter.PokemonTreeDtos.WriteLetterRequest;
import com.pokeletter.publicletter.PokemonTreeDtos.WriteLetterResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "포켓몬 트리", description = "포켓몬 공용 트리 목록·보기·편지 열기·편지 쓰기")
@RestController
@RequestMapping("/api/v1/pokemon-trees")
class PokemonTreeController {

	private final PokemonTreeService pokemonTreeService;

	private final LandingService landingService;

	PokemonTreeController(PokemonTreeService pokemonTreeService, LandingService landingService) {
		this.pokemonTreeService = pokemonTreeService;
		this.landingService = landingService;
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

	@Operation(summary = "인기 포켓몬",
			description = "누구나. 포켓몬 트리 찾기의 인기 포켓몬 (#271). 랜딩과 같은 기준: 방금 끝난 3시간 구간(KST 0·3·6·9·12·15·18·21시 시작)에 "
					+ "받은 보이는 편지 수로 순위를 매기고, 그 구간에 편지가 없을 때만 누적 기준(basis=ALL_TIME, from·to는 null)이다. "
					+ "같은 수는 같은 순위(1·1·2·3위)로 3위까지, 순위 → 누적 편지 수 → 도감 번호 순으로 많아야 5개. "
					+ "letterCount는 누적 편지 수다. 구간마다 한 번 세어 다음 구간까지 고정한다. 트리가 없으면 trees=[]. "
					+ "Cache-Control: public, max-age=60")
	@ApiResponse(responseCode = "200", description = "성공")
	@GetMapping("/popular")
	ResponseEntity<PopularTreesDtos.PopularTreesResponse> popular() {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.maxAge(Duration.ofSeconds(60)).cachePublic())
			.body(landingService.popularTrees());
	}

	@Operation(summary = "포켓몬 트리 보기",
			description = "누구나 부를 수 있다. 장식은 최근 편지부터 10개씩이고 편지 내용은 없다 (US-16). "
					+ "편지가 없는 포켓몬도 200이고 letterCount가 0이다 (MR-10). me는 로그인했을 때만 있다. "
					+ "locked는 공개 시각과 무관하게 타인의 나만 보기 편지일 때 true. Cache-Control: no-store")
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

	@Operation(summary = "편지 열기", description = "공개 후 작성자 또는 작성자가 공개한 경우에만 연다 (POL-PUB-06, 14). Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "403", description = "공개 전 (NOT_REVEALED) 또는 타인의 나만 보기 편지 (LETTER_PRIVATE)")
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

	@Operation(summary = "포켓몬에게 편지 쓰기",
			description = "로그인과 CSRF 필요. 닉네임은 계정 닉네임, 포켓몬은 트리가 정한다 (MR-01, 02). "
					+ "응답의 letter는 트리 장식과 같은 형태이며 작성자 본인이므로 locked는 false. "
					+ "처리 순서: 읽기 전용 확인 → 입력 검증 → 닉네임 확인 → 볼·포켓몬 확인 → 욕설 필터 → "
					+ "같은 requestId면 200으로 처음 편지(한도를 세지 않음) → 구간 한도 → 저장 (TD-16). "
					+ "한도는 KST 0·3·6·9·12·15·18·21시에 시작하는 3시간 구간마다 1인 3통, 같은 포켓몬 1통이고 숨긴 편지도 센다 "
					+ "(POL-PUB-05, #174)")
	@ApiResponse(responseCode = "201", description = "저장됨")
	@ApiResponse(responseCode = "200", description = "같은 requestId로 이미 저장된 편지")
	@ApiResponse(responseCode = "400", description = "입력 검증 실패 (INVALID_INPUT, fields.requestId·content·ballId)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "CSRF 토큰 없음 (FORBIDDEN) 또는 읽기 전용 기간 (LETTERS_CLOSED)")
	@ApiResponse(responseCode = "404", description = "없는 도감 번호 (POKEMON_NOT_FOUND) 또는 활성 볼이 아님 (BALL_NOT_FOUND)")
	@ApiResponse(responseCode = "409", description = "닉네임 없음 (NICKNAME_REQUIRED), 이번 구간에 3통을 보냄 (LETTER_LIMIT), "
			+ "이번 구간에 이 포켓몬에게 보냄 (POKEMON_LETTER_LIMIT)")
	@ApiResponse(responseCode = "422", description = "욕설이 있고 allowMasking=false (INAPPROPRIATE_CONTENT, fields.content)")
	@PostMapping("/{dexNo}/letters")
	ResponseEntity<WriteLetterResponse> write(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "전국도감 번호 (기본 종)") @PathVariable int dexNo,
			@RequestBody WriteLetterRequest request) {
		PokemonTreeService.WriteResult result = pokemonTreeService.write(dexNo, principal.userId(), request);
		return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.response());
	}

	private static Long userId(LoginPrincipal principal) {
		return principal == null ? null : principal.userId();
	}

}
