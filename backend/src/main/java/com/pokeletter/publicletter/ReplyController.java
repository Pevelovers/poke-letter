package com.pokeletter.publicletter;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.publicletter.ReplyDtos.ReplyView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "포켓몬 답장", description = "내 트리에 달린 포켓몬 답장 열기")
@RestController
class ReplyController {

	private final ReplyService replyService;

	ReplyController(ReplyService replyService) {
		this.replyService = replyService;
	}

	@Operation(summary = "답장 열기",
			description = "트리 주인이 답장 장식을 하나씩 눌러 연다. 로그인과 CSRF 필요, 공개 후에만 연다. "
					+ "처음 열 때만 기록하고, 다시 불러도 같은 응답이며 openedAt은 처음 연 시각이다. "
					+ "text는 이 포켓몬의 고유 답장, 없으면 공통 문구이고 볼 때마다 현재 문구를 쓴다 (POL-PUB-09). "
					+ "Cache-Control: no-store")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "트리 주인이 아님 또는 CSRF 토큰 없음 (FORBIDDEN), 공개 전 (NOT_REVEALED)")
	@ApiResponse(responseCode = "404",
			description = "트리 없음 (TREE_NOT_FOUND), 이 포켓몬에게 보낸 숨기지 않은 편지가 없음 (REPLY_NOT_FOUND)")
	@ApiResponse(responseCode = "409", description = "고유 답장과 공통 문구가 모두 없어 열 수 없음 (REPLY_NOT_READY)")
	@PostMapping("/api/v1/trees/{treeId}/replies/{dexNo}/open")
	ResponseEntity<ReplyView> open(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId,
			@Parameter(description = "답장을 보낸 포켓몬의 전국도감 번호 (기본 종)") @PathVariable int dexNo) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(replyService.open(treeId, principal.userId(), dexNo));
	}

}
