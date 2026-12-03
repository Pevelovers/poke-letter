package com.pokeletter.user;

import jakarta.servlet.http.HttpSession;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/**
 * "탈퇴 신청이 취소되었어요" 안내를 한 번만 보여 주기 위한 세션 표시 (TD-10). 로그인할 때 탈퇴 유예를 복구하면
 * 세션에 적고, 다음 {@code GET /api/v1/me}가 읽고 지운다.
 *
 * <p>로그인 성공 뒤 세션 ID가 바뀌어도(세션 고정 공격 방지) 속성은 그대로 옮겨진다.
 */
public final class WithdrawalCancelNotice {

	static final String ATTRIBUTE = WithdrawalCancelNotice.class.getName();

	private WithdrawalCancelNotice() {
	}

	/** 지금 요청의 세션에 적는다. 요청 밖(테스트, 배치)에서는 아무것도 하지 않는다. */
	public static void remember() {
		RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
		if (attributes != null) {
			attributes.setAttribute(ATTRIBUTE, Boolean.TRUE, RequestAttributes.SCOPE_SESSION);
		}
	}

	/** 적혀 있으면 지우고 {@code true}. */
	static boolean consume(HttpSession session) {
		if (session == null || session.getAttribute(ATTRIBUTE) == null) {
			return false;
		}
		session.removeAttribute(ATTRIBUTE);
		return true;
	}

}
