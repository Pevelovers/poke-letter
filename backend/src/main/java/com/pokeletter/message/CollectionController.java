package com.pokeletter.message;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.message.MessageDtos.CollectionView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "캐릭터")
@RestController
@RequestMapping("/api/v1/trees/{treeId}/collection")
class CollectionController {

	private final MessageBoxService messageBoxService;

	CollectionController(MessageBoxService messageBoxService) {
		this.messageBoxService = messageBoxService;
	}

	@Operation(summary = "받은 포켓몬 모아보기",
			description = "트리 주인만 공개 후에 본다. 친구 편지의 포켓몬을 같은 캐릭터·이로치 여부로 묶는다 (F-CHR-03, POL-CHR-05, 12). "
					+ "도감 순서, 같은 포켓몬이면 일반 먼저. 포켓몬 답장은 넣지 않는다. 전체 도감·수집률·빈칸은 주지 않는다. "
					+ "트리당 편지가 최대 200통이라 페이지를 나누지 않는다. 로그인 필요")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "트리 주인 아님 (FORBIDDEN) 또는 공개 전 (NOT_REVEALED)")
	@ApiResponse(responseCode = "404", description = "트리 없음 (TREE_NOT_FOUND)")
	@GetMapping
	ResponseEntity<CollectionView> collection(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(messageBoxService.collection(treeId, principal.userId()));
	}

}
