package com.pokeletter.auth;

import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;

/**
 * 읽기 전용 시각({@code lettersCloseAt}) 이후 계정이 없는 사람의 로그인 (POL-END-04, #150). 계정을 만들지 않는다.
 * 로그인 실패 처리기가 이 오류를 보고 가입 마감 안내 경로로 보낸다.
 */
public class SignupClosedException extends OAuth2AuthenticationException {

	public static final String ERROR_CODE = "signup_closed";

	public SignupClosedException() {
		super(new OAuth2Error(ERROR_CODE), "읽기 전용 기간이라 새 계정을 만들지 않습니다");
	}

	static boolean matches(Exception exception) {
		return exception instanceof OAuth2AuthenticationException oauth2
				&& ERROR_CODE.equals(oauth2.getError().getErrorCode());
	}

}
