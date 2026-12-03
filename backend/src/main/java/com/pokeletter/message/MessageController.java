package com.pokeletter.message;

import com.pokeletter.auth.LoginPrincipal;
import com.pokeletter.message.MessageDtos.CreateMessageRequest;
import com.pokeletter.message.MessageDtos.CreateMessageResponse;
import com.pokeletter.message.MessageDtos.MessagePage;
import com.pokeletter.message.MessageDtos.MessageView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "메시지", description = "트리에 메시지 남기기")
@RestController
@RequestMapping("/api/v1/trees/{treeId}/messages")
class MessageController {

	private final MessageService messageService;

	private final MessageBoxService messageBoxService;

	MessageController(MessageService messageService, MessageBoxService messageBoxService) {
		this.messageService = messageService;
		this.messageBoxService = messageBoxService;
	}

	@Operation(summary = "메시지 보내기",
			description = "로그인 없이 누구나 보낸다. CSRF 대상이 아니다 (POL-ABU-04). 닉네임 1~10자, 내용 1~500자 "
					+ "(코드 포인트, \\r\\n·\\r은 \\n으로 바꾼 뒤 셈). 닉네임과 내용은 욕설을 *로 가린 뒤 저장한다 (POL-FLT-02, 03). "
					+ "allowMasking이 false이고 욕설이 감지되면 저장하지 않고 422 (POL-FLT-07). "
					+ "같은 requestId로 다시 보내면 새로 저장하지 않고 200과 처음 편지를 돌려준다 (#81). "
					+ "IP당 1분 5회, 1시간 30회 (POL-ABU-01)")
	@ApiResponse(responseCode = "201", description = "저장됨")
	@ApiResponse(responseCode = "200", description = "같은 requestId로 이미 저장된 편지")
	@ApiResponse(responseCode = "400",
			description = "입력값 (INVALID_INPUT, fields.requestId·nickname·content·characterId·ballId)")
	@ApiResponse(responseCode = "404",
			description = "트리·캐릭터·볼 없음 (TREE_NOT_FOUND, CHARACTER_NOT_FOUND, BALL_NOT_FOUND)")
	@ApiResponse(responseCode = "409", description = "트리에 메시지 200개 (TREE_FULL)")
	@ApiResponse(responseCode = "422",
			description = "allowMasking=false이고 욕설 감지 (INAPPROPRIATE_CONTENT, fields에 걸린 칸 이름만)")
	@ApiResponse(responseCode = "429", description = "횟수 제한 초과 (TOO_MANY_REQUESTS)",
			headers = @Header(name = "Retry-After", description = "다시 보낼 수 있을 때까지 남은 초"))
	@PostMapping
	ResponseEntity<CreateMessageResponse> create(
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId,
			@RequestBody CreateMessageRequest request, HttpServletRequest servletRequest) {
		// 리버스 프록시 뒤에서는 RemoteIpValve가 X-Forwarded-For의 실제 IP로 바꿔 둔다 (forward-headers-strategy: native)
		MessageService.Result result = messageService.create(treeId, request, servletRequest.getRemoteAddr());
		return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.message());
	}

	@Operation(summary = "메시지 열어 보기",
			description = "트리 주인만 공개 후에 본다 (POL-RVL-01, 03). 오래된 순 (POL-TRE-04). 로그인 필요")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "400", description = "page가 음수이거나 size가 1~50 밖 (INVALID_INPUT)")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "트리 주인 아님 (FORBIDDEN) 또는 공개 전 (NOT_REVEALED)")
	@ApiResponse(responseCode = "404", description = "트리 없음 (TREE_NOT_FOUND)")
	@GetMapping
	ResponseEntity<MessagePage> list(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId,
			@Parameter(description = "페이지, 0부터") @RequestParam(defaultValue = "0") @Min(value = 0,
					message = "0 이상이어야 해요.") int page,
			@Parameter(description = "페이지 크기, 기본 20, 최대 50") @RequestParam(defaultValue = "20") @Min(value = 1,
					message = "1~50이어야 해요.") @Max(value = 50, message = "1~50이어야 해요.") int size) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(messageBoxService.list(treeId, principal.userId(), page, size));
	}

	@Operation(summary = "메시지 하나 열기", description = "개봉 연출에서 한 개씩 열 때 쓴다. 트리 주인만 공개 후에 본다. 로그인 필요")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "트리 주인 아님 (FORBIDDEN) 또는 공개 전 (NOT_REVEALED)")
	@ApiResponse(responseCode = "404", description = "트리·메시지 없음 (TREE_NOT_FOUND, MESSAGE_NOT_FOUND)")
	@GetMapping("/{messageId}")
	ResponseEntity<MessageView> open(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId,
			@PathVariable long messageId) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(messageBoxService.open(treeId, principal.userId(), messageId));
	}

	@Operation(summary = "메시지 삭제",
			description = "트리 주인만, 공개 전에도 지울 수 있다. 영구 삭제 (POL-MSG-06). 로그인과 CSRF 필요")
	@ApiResponse(responseCode = "204", description = "삭제됨")
	@ApiResponse(responseCode = "401", description = "로그인 필요 (UNAUTHORIZED)")
	@ApiResponse(responseCode = "403", description = "트리 주인 아님 또는 CSRF 토큰 없음 (FORBIDDEN)")
	@ApiResponse(responseCode = "404", description = "트리·메시지 없음 (TREE_NOT_FOUND, MESSAGE_NOT_FOUND)")
	@DeleteMapping("/{messageId}")
	ResponseEntity<Void> delete(@AuthenticationPrincipal LoginPrincipal principal,
			@Parameter(description = "공유 ID (영숫자 10자)") @PathVariable String treeId,
			@PathVariable long messageId) {
		messageBoxService.delete(treeId, principal.userId(), messageId);
		return ResponseEntity.noContent().build();
	}

}
