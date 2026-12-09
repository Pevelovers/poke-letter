package com.pokeletter.unite;

import com.pokeletter.global.config.ListCache;
import com.pokeletter.unite.UniteDtos.UniteCharacterList;
import com.pokeletter.unite.UniteDtos.UniteDecoration;
import com.pokeletter.unite.UniteDtos.UniteLetterView;
import com.pokeletter.unite.UniteDtos.UniteTreeView;
import com.pokeletter.unite.UniteDtos.WriteUniteLetterRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "유나이트 트리", description = "유나이트 작별 트리 보기·편지 열기·작별 편지 쓰기")
@RestController
class UniteController {

	private final UniteTreeService uniteTreeService;

	UniteController(UniteTreeService uniteTreeService) {
		this.uniteTreeService = uniteTreeService;
	}

	@Operation(summary = "유나이트 포켓몬 목록",
			description = "누구나 부를 수 있다. 활성 포켓몬만, 정해진 순서로 전부 (F-UNI-03). 이미지 주소는 slug로 만든다 (TD-22). "
					+ "Cache-Control: public, max-age=86400과 ETag. 대체 팩(ornament)은 아직 빈 목록이다 (#74)")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "304", description = "If-None-Match의 ETag와 같음")
	@GetMapping("/api/v1/unite-characters")
	ResponseEntity<UniteCharacterList> characters() {
		return ResponseEntity.ok().cacheControl(ListCache.CONTROL).body(uniteTreeService.characters());
	}

	@Operation(summary = "유나이트 트리 보기",
			description = "누구나 부를 수 있다. 숨기지 않은 편지를 최근 편지부터 size개씩. 편지 내용은 없고 우표(주력 포켓몬)는 "
					+ "공개 전에도 보인다 (TD-22). acceptingLetters가 false면 접수 마감 (F-UNI-05). "
					+ "Cache-Control: public, max-age=5")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "400", description = "page가 음수이거나 size가 1~50 밖 (INVALID_INPUT)")
	@GetMapping("/api/v1/unite-tree")
	ResponseEntity<UniteTreeView> view(
			@Parameter(description = "페이지, 0부터") @RequestParam(defaultValue = "0") @Min(value = 0,
					message = "0 이상이어야 해요.") int page,
			@Parameter(description = "페이지 크기, 기본 20, 1~50") @RequestParam(defaultValue = "20") @Min(value = 1,
					message = "1~50이어야 해요.") @Max(value = 50, message = "1~50이어야 해요.") int size) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.maxAge(Duration.ofSeconds(5)).cachePublic())
			.body(uniteTreeService.view(page, size));
	}

	@Operation(summary = "유나이트 편지 열기",
			description = "누구나 부를 수 있다. 공개 후에만 연다 (POL-UNI-04). Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "403", description = "공개 전 (NOT_REVEALED)")
	@ApiResponse(responseCode = "404", description = "숨긴 편지나 없는 편지 (LETTER_NOT_FOUND)")
	@GetMapping("/api/v1/unite-tree/letters/{letterId}")
	ResponseEntity<UniteLetterView> open(@PathVariable long letterId) {
		return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(uniteTreeService.open(letterId));
	}

	@Operation(summary = "작별 편지 쓰기",
			description = "로그인 없이 누구나 보낸다. CSRF 대상이 아니다 (POL-ABU-04). 볼이 없다 (TD-22). 닉네임 1~10자, "
					+ "내용 1~500자 (코드 포인트). 욕설은 *로 가린 뒤 저장하고, allowMasking이 false이고 욕설이 감지되면 "
					+ "저장하지 않고 422 (POL-FLT-07). 닉네임에 운영자 사칭 단어가 있으면 가리지 않고 400 (TD-30). "
					+ "같은 requestId로 다시 보내면 새로 저장하지 않고 200과 처음 편지를 돌려준다. "
					+ "IP당 1분 5회, 1시간 30회, 개인 트리 메시지와 따로 센다 (TD-29)")
	@ApiResponse(responseCode = "201", description = "저장됨")
	@ApiResponse(responseCode = "200", description = "같은 requestId로 이미 저장된 편지")
	@ApiResponse(responseCode = "400", description = "입력값 (INVALID_INPUT, fields.requestId·nickname·content·"
			+ "uniteCharacterId) 또는 운영자 사칭 닉네임 (INAPPROPRIATE_NICKNAME, 감지된 단어는 넣지 않음)")
	@ApiResponse(responseCode = "403", description = "접수 마감 (LETTERS_CLOSED)")
	@ApiResponse(responseCode = "404", description = "활성 유나이트 포켓몬이 아님 (UNITE_CHARACTER_NOT_FOUND)")
	@ApiResponse(responseCode = "422",
			description = "allowMasking=false이고 욕설 감지 (INAPPROPRIATE_CONTENT, fields에 걸린 칸 이름만)")
	@ApiResponse(responseCode = "429", description = "횟수 제한 초과 (TOO_MANY_REQUESTS)",
			headers = @Header(name = "Retry-After", description = "다시 보낼 수 있을 때까지 남은 초"))
	@PostMapping("/api/v1/unite-tree/letters")
	ResponseEntity<UniteDecoration> write(@RequestBody WriteUniteLetterRequest request,
			HttpServletRequest servletRequest) {
		// 리버스 프록시 뒤에서는 RemoteIpValve가 X-Forwarded-For의 실제 IP로 바꿔 둔다 (forward-headers-strategy: native)
		UniteTreeService.WriteResult result = uniteTreeService.write(request, servletRequest.getRemoteAddr());
		return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.letter());
	}

}
