package com.pokeletter.report;

import com.pokeletter.auth.LoginPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "신고", description = "공용 편지와 유나이트 편지 신고")
@RestController
@RequestMapping("/api/v1")
class ReportController {

	private static final String DESCRIPTION = "로그인과 CSRF 필요. 요청 본문 없음, 사유를 받지 않는다 (TD-17). "
			+ "같은 사람이 다시 신고해도 204이고 1건으로 센다. 자기 편지도 신고할 수 있고 공개 전에도 신고할 수 있다. "
			+ "신고가 5건 이상이고 운영자 확인(reviewed_at)이 없으면 편지를 숨긴다 (POL-RPT-02, 03, TD-18)";

	private final ReportService reportService;

	ReportController(ReportService reportService) {
		this.reportService = reportService;
	}

	@Operation(summary = "공용 편지 신고", description = DESCRIPTION)
	@ApiResponse(responseCode = "204", description = "신고함 (다시 신고해도 같음)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "CSRF 토큰 없음 (FORBIDDEN)")
	@ApiResponse(responseCode = "404", description = "없거나 숨긴 편지, 작성자가 탈퇴 유예 중 (LETTER_NOT_FOUND)")
	@PostMapping("/public-letters/{letterId}/reports")
	ResponseEntity<Void> reportPublicLetter(@AuthenticationPrincipal LoginPrincipal principal,
			@PathVariable long letterId) {
		reportService.reportPublicLetter(letterId, principal.userId());
		return ResponseEntity.noContent().build();
	}

	@Operation(summary = "유나이트 편지 신고", description = DESCRIPTION)
	@ApiResponse(responseCode = "204", description = "신고함 (다시 신고해도 같음)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "CSRF 토큰 없음 (FORBIDDEN)")
	@ApiResponse(responseCode = "404", description = "없거나 숨긴 편지 (LETTER_NOT_FOUND)")
	@PostMapping("/unite-letters/{letterId}/reports")
	ResponseEntity<Void> reportUniteLetter(@AuthenticationPrincipal LoginPrincipal principal,
			@PathVariable long letterId) {
		reportService.reportUniteLetter(letterId, principal.userId());
		return ResponseEntity.noContent().build();
	}

}
