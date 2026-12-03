package com.pokeletter.user;

import com.pokeletter.auth.LoginPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "계정", description = "로그인한 트리 주인의 정보와 탈퇴")
@RestController
@RequestMapping("/api/v1/me")
class MeController {

	private final MeService meService;

	MeController(MeService meService) {
		this.meService = meService;
	}

	@Operation(summary = "내 정보",
			description = "로그인 제공자, 트리 주인 닉네임, 내 트리 요약. 트리를 만들기 전이면 nickname과 tree는 null. "
					+ "탈퇴 유예 중 로그인해 탈퇴 신청이 취소됐으면 로그인 뒤 처음 한 번만 withdrawalCancelled가 true (TD-10)")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "401", description = "로그인 필요, 또는 다른 기기에서 탈퇴를 신청한 세션 (UNAUTHORIZED)")
	@GetMapping
	ResponseEntity<MeResponse> me(@AuthenticationPrincipal LoginPrincipal principal, HttpServletRequest request) {
		boolean withdrawalCancelled = WithdrawalCancelNotice.consume(request.getSession(false));
		return meService.me(principal.userId(), withdrawalCancelled)
			.map(ResponseEntity::ok)
			.orElseGet(() -> ResponseEntity.status(401).build());
	}

	@Operation(summary = "탈퇴 신청",
			description = "탈퇴를 신청하고 세션을 끝낸다. 7일 동안 없는 사람처럼 숨기고(트리 404), 7일 안에 같은 계정으로 로그인하면 "
					+ "취소된다. 7일이 지나면 계정과 트리, 받은 메시지, 쓴 공용 편지, 답장 기록을 영구 삭제한다 (POL-PRV-03, TD-10). CSRF 필요")
	@ApiResponse(responseCode = "204", description = "탈퇴 신청됨")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "CSRF 토큰 없음 (FORBIDDEN)")
	@DeleteMapping
	ResponseEntity<Void> withdraw(@AuthenticationPrincipal LoginPrincipal principal, HttpServletRequest request,
			HttpServletResponse response) {
		meService.withdraw(principal.userId());
		new SecurityContextLogoutHandler().logout(request, response, null);
		return ResponseEntity.noContent().build();
	}

}
