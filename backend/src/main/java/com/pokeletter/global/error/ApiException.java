package com.pokeletter.global.error;

import java.util.Map;

/**
 * 공통 에러 형식으로 응답할 비즈니스 예외. {@link GlobalExceptionHandler}가 {@link ErrorCode}의 상태와 문구로 바꾼다.
 *
 * <p>{@code fields}에는 칸 이름과 사유만 넣는다. 사용자가 입력한 값이나 감지된 단어는 넣지 않는다 (POL-FLT-06, 07).
 */
public class ApiException extends RuntimeException {

	private final ErrorCode errorCode;

	private final Map<String, String> fields;

	public ApiException(ErrorCode errorCode) {
		this(errorCode, null);
	}

	public ApiException(ErrorCode errorCode, Map<String, String> fields) {
		super(errorCode.name());
		this.errorCode = errorCode;
		this.fields = fields;
	}

	public ErrorCode errorCode() {
		return errorCode;
	}

	public Map<String, String> fields() {
		return fields;
	}

}
