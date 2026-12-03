package com.pokeletter.global.ratelimit;

import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;

/** {@code 429 TOO_MANY_REQUESTS}. 응답에 {@code Retry-After}(초) 헤더를 붙인다 (POL-ABU-01). */
public class TooManyRequestsException extends ApiException {

	private final long retryAfterSeconds;

	public TooManyRequestsException(long retryAfterSeconds) {
		super(ErrorCode.TOO_MANY_REQUESTS);
		this.retryAfterSeconds = retryAfterSeconds;
	}

	public long retryAfterSeconds() {
		return retryAfterSeconds;
	}

}
