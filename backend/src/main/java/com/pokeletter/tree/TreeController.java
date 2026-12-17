package com.pokeletter.tree;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.tree.TreeDtos.CreateTreeRequest;
import com.pokeletter.tree.TreeDtos.CreateTreeResponse;
import com.pokeletter.tree.TreeDtos.Settings;
import com.pokeletter.tree.TreeDtos.SettingsRequest;
import com.pokeletter.tree.TreeDtos.TreeView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@Tag(name = "트리", description = "트리 만들기와 보기")
@RestController
@RequestMapping("/api/v1/trees")
class TreeController {

	private final TreeService treeService;

	TreeController(TreeService treeService) {
		this.treeService = treeService;
	}

	@Operation(summary = "트리 만들기",
			description = "트리 주인 닉네임을 정하고 트리를 만든다. 닉네임은 앞뒤 공백을 지운 뒤 1~10자이고 바꿀 수 없다 (POL-TRE-02). "
					+ "계정당 1개 (POL-TRE-01). 로그인과 CSRF 필요")
	@ApiResponse(responseCode = "201", description = "생성됨")
	@ApiResponse(responseCode = "400", description = "닉네임 길이 (INVALID_INPUT, fields.nickname) "
			+ "또는 욕설·음담패설 (INAPPROPRIATE_NICKNAME, 감지된 단어는 넣지 않음)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "CSRF 토큰 없음 (FORBIDDEN)")
	@ApiResponse(responseCode = "409", description = "이미 트리가 있음 (TREE_ALREADY_EXISTS)")
	@PostMapping
	ResponseEntity<CreateTreeResponse> create(@AuthenticationPrincipal LoginPrincipal principal,
			@RequestBody CreateTreeRequest request) {
		Tree tree = treeService.create(principal.userId(), request.nickname());
		String shareUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
			.path("/t/{treeId}")
			.buildAndExpand(tree.getPublicId())
			.toUriString();
		return ResponseEntity.status(HttpStatus.CREATED)
			.body(new CreateTreeResponse(tree.getPublicId(), tree.getOwner().getNickname(), shareUrl));
	}

	@Operation(summary = "편지 수 비공개 설정", description = "트리 주인 전용. 로그인과 CSRF 필요. 기본값 false")
	@ApiResponse(responseCode = "200", description = "저장된 설정")
	@ApiResponse(responseCode = "400", description = "불리언 필수 (INVALID_INPUT)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "주인이 아니거나 CSRF 검증 실패 (FORBIDDEN)")
	@ApiResponse(responseCode = "404", description = "트리 없음 (TREE_NOT_FOUND)")
	@PatchMapping("/{treeId}/settings")
	Settings settings(@AuthenticationPrincipal LoginPrincipal principal, @PathVariable String treeId,
			@RequestBody SettingsRequest request) {
		// 문자열과 숫자가 불리언으로 자동 변환되는 것을 막는다.
		if (!(request.hideMessageCount() instanceof Boolean hidden)) {
			throw new ApiException(ErrorCode.INVALID_INPUT);
		}
		treeService.updateSettings(treeId, principal.userId(), hidden);
		return new Settings(hidden);
	}

	@Operation(summary = "트리 보기",
			description = "비공개 방문자는 page와 공개 시각에 관계없이 무작위 볼 10개만 받고 편지 수, 페이지, 답장은 생략한다. 그 외에는 장식을 오래된 순으로 10개씩 제공한다 (POL-TRE-04). "
					+ "메시지 내용은 공개 여부와 상관없이 없고, 공개 전에는 장식의 character가 null이다 (POL-RVL-01, 03). "
					+ "공개 시각 경계에서 캐시된 응답을 쓰지 않도록 Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "400", description = "page가 음수 (INVALID_INPUT)")
	@ApiResponse(responseCode = "404", description = "트리 없음 (TREE_NOT_FOUND)")
	@GetMapping("/{treeId}")
	ResponseEntity<TreeView> view(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId,
			@Parameter(description = "장식 페이지, 0부터") @RequestParam(defaultValue = "0") @Min(value = 0,
					message = "0 이상이어야 해요.") int page) {
		Long viewerId = principal == null ? null : principal.userId();
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(treeService.view(treeId, viewerId, page));
	}

}
