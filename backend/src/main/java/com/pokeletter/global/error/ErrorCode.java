package com.pokeletter.global.error;

import org.springframework.http.HttpStatus;

/** 에러 코드와 HTTP 상태, 기본 문구 ({@code docs/api/api-spec.md}의 "에러 응답"). */
public enum ErrorCode {

	INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력값을 확인해 주세요."),
	INAPPROPRIATE_NICKNAME(HttpStatus.BAD_REQUEST, "사용할 수 없는 닉네임이에요."),
	UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "로그인이 필요해요."),
	FORBIDDEN(HttpStatus.FORBIDDEN, "권한이 없어요."),
	NOT_REVEALED(HttpStatus.FORBIDDEN, "아직 공개 시각이 아니에요."),
	NOT_FOUND(HttpStatus.NOT_FOUND, "요청한 주소를 찾을 수 없어요."),
	TREE_NOT_FOUND(HttpStatus.NOT_FOUND, "트리를 찾을 수 없어요."),
	MESSAGE_NOT_FOUND(HttpStatus.NOT_FOUND, "메시지를 찾을 수 없어요."),
	CHARACTER_NOT_FOUND(HttpStatus.NOT_FOUND, "캐릭터를 찾을 수 없어요."),
	BALL_NOT_FOUND(HttpStatus.NOT_FOUND, "볼을 찾을 수 없어요."),
	UNITE_CHARACTER_NOT_FOUND(HttpStatus.NOT_FOUND, "유나이트 포켓몬을 찾을 수 없어요."),
	POKEMON_NOT_FOUND(HttpStatus.NOT_FOUND, "포켓몬을 찾을 수 없어요."),
	LETTER_PRIVATE(HttpStatus.FORBIDDEN, "쓴 사람만 볼 수 있는 편지예요."),
	LETTER_NOT_FOUND(HttpStatus.NOT_FOUND, "편지를 찾을 수 없어요."),
	REPLY_NOT_FOUND(HttpStatus.NOT_FOUND, "답장을 찾을 수 없어요."),

	REPLY_NOT_READY(HttpStatus.CONFLICT, "아직 답장을 쓰는 중이에요."),
	TREE_ALREADY_EXISTS(HttpStatus.CONFLICT, "이미 트리가 있어요."),
	TREE_FULL(HttpStatus.CONFLICT, "트리에 더 이상 메시지를 달 수 없어요."),
	NICKNAME_REQUIRED(HttpStatus.CONFLICT, "닉네임을 먼저 정해 주세요."),
	/** 3시간 구간(KST 0·3·6·9·12·15·18·21시 시작)마다 3통 초과. 다시 보낼 시각은 트리 보기의 {@code me.windowEndsAt} (#174) */
	LETTER_LIMIT(HttpStatus.CONFLICT, "편지를 모두 보냈어요. 다음 시간대에 다시 보내 주세요."),
	/** 같은 포켓몬에게 구간마다 1통 초과 (#174) */
	POKEMON_LETTER_LIMIT(HttpStatus.CONFLICT, "이 포켓몬에게는 다음 시간대에 다시 보낼 수 있어요."),
	LETTERS_CLOSED(HttpStatus.FORBIDDEN, "지금은 편지를 받지 않아요."),
	/** 읽기 전용 시각({@code lettersCloseAt}) 이후 트리 만들기 (POL-END-04, #150) */
	TREE_CREATION_CLOSED(HttpStatus.FORBIDDEN, "새 트리는 만들 수 없어요."),
	INAPPROPRIATE_CONTENT(HttpStatus.UNPROCESSABLE_CONTENT, "부적절한 표현이 있어요."),
	TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "요청이 너무 많아요. 잠시 후 다시 시도해 주세요."),
	INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "일시적인 오류가 발생했어요.");

	private final HttpStatus status;

	private final String message;

	ErrorCode(HttpStatus status, String message) {
		this.status = status;
		this.message = message;
	}

	public HttpStatus status() {
		return status;
	}

	public String message() {
		return message;
	}

}
