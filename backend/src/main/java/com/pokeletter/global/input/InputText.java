package com.pokeletter.global.input;

import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * 세 트리가 같이 쓰는 글 입력 규칙 ({@code docs/api/api-spec.md} 공통, TD-12).
 *
 * <ul>
 * <li>글자 수는 유니코드 코드 포인트로 센다. FE {@code Array.from(value).length}, DB {@code VARCHAR(n)}과 같은 기준이다.
 * 🎄는 1자, 👨‍👩‍👧는 5자다.
 * <li>저장 전에 {@code \r\n}, {@code \r}을 {@code \n}으로 바꾸고, 바꾼 뒤에 센다. 줄바꿈은 1자다.
 * <li>줄바꿈을 뺀 제어 문자(유니코드 {@code Cc}, 탭 포함)와 글자 방향 문자(U+202A~U+202E, U+2066~U+2069)는 지운다
 * (POL-MSG-07, #148). 글자 방향 문자는 보이지 않지만 글자 순서를 뒤집어 닉네임을 꾸미는 데 쓰일 수 있다. 이모지를 잇는
 * ZWJ(U+200D) 등 그 밖의 서식 문자는 남긴다.
 * </ul>
 */
public final class InputText {

	/** 지울 문자: 제어 문자와 글자 방향 문자 중 줄바꿈이 아닌 것. */
	private static final Pattern REMOVED = Pattern.compile("[\\p{Cc}\\u202A-\\u202E\\u2066-\\u2069&&[^\\n]]");

	private InputText() {
	}

	/** {@code null}은 빈 문자열로, {@code \r\n}·{@code \r}은 {@code \n}으로 바꾼다. */
	public static String normalizeNewlines(String raw) {
		if (raw == null) {
			return "";
		}
		return raw.replace("\r\n", "\n").replace('\r', '\n');
	}

	/**
	 * 줄바꿈을 정규화하고 제어 문자와 글자 방향 문자를 지운다. 길이 확인·앞뒤 공백 제거·필터 검사보다 먼저 한다.
	 */
	public static String sanitize(String raw) {
		return REMOVED.matcher(normalizeNewlines(raw)).replaceAll("");
	}

	/** 코드 포인트 개수. */
	public static int length(String value) {
		return value.codePointCount(0, value.length());
	}

	/**
	 * 줄바꿈을 정규화하고 제어 문자·글자 방향 문자를 지우고 앞뒤 공백을 지운 뒤 {@code min}~{@code max}자인지 확인한다. 아니면 {@code 400 INVALID_INPUT}
	 * ({@code fields.<field>}).
	 * @return 정리하고 앞뒤 공백을 지운 값
	 */
	public static String require(String field, String raw, int min, int max) {
		String value = sanitize(raw).strip();
		int length = length(value);
		if (length < min || length > max) {
			throw new ApiException(ErrorCode.INVALID_INPUT, Map.of(field, min + "~" + max + "자로 입력해 주세요."));
		}
		return value;
	}

	/**
	 * 중복 저장 방지 번호. FE가 만든 UUID 문자열(36자)만 받는다. 대소문자는 그대로 둔다 (#81). 아니면
	 * {@code 400 INVALID_INPUT} ({@code fields.requestId}).
	 */
	public static String requireRequestId(String requestId) {
		if (requestId != null && requestId.length() == 36) {
			try {
				UUID.fromString(requestId);
				return requestId;
			}
			catch (IllegalArgumentException exception) {
				// 아래에서 거절한다
			}
		}
		throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("requestId", "UUID 형식이어야 해요."));
	}

	/** 필수 숫자 칸. 없으면 {@code 400 INVALID_INPUT} ({@code fields.<field>}). */
	public static Integer requireValue(String field, Integer value) {
		if (value == null) {
			throw new ApiException(ErrorCode.INVALID_INPUT, Map.of(field, "필수 항목이에요."));
		}
		return value;
	}

}
