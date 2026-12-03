package com.pokeletter.message;

import com.pokeletter.message.MessageDtos.CreateMessageRequest;
import com.pokeletter.message.MessageDtos.CreateMessageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "메시지", description = "트리에 메시지 남기기")
@RestController
@RequestMapping("/api/v1/trees/{treeId}/messages")
class MessageController {

	private final MessageService messageService;

	MessageController(MessageService messageService) {
		this.messageService = messageService;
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

}
