package com.pokeletter.global.input;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import org.junit.jupiter.api.Test;

class InputTextTests {

	@Test
	void 이모지_하나는_1자다() {
		assertThat(InputText.length("🎄")).isEqualTo(1);
		assertThat(InputText.length("🎄".repeat(300))).isEqualTo(300);
	}

	@Test
	void 합쳐진_이모지는_구성_코드_포인트_수만큼_센다() {
		// 남자 + ZWJ + 여자 + ZWJ + 여자아이
		assertThat(InputText.length("👨‍👩‍👧")).isEqualTo(5);
	}

	@Test
	void 한글은_한_글자가_1자다() {
		assertThat(InputText.length("가나다라마바사아자차")).isEqualTo(10);
	}

	@Test
	void 줄바꿈은_LF로_바꾼다() {
		assertThat(InputText.normalizeNewlines("가\r\n나\r다\n라")).isEqualTo("가\n나\n다\n라");
		assertThat(InputText.normalizeNewlines(null)).isEmpty();
	}

	@Test
	void 줄바꿈은_정규화한_뒤_1자로_센다() {
		String value = InputText.require("content", "가\r\n나", 1, 3);

		assertThat(value).isEqualTo("가\n나");
		assertThat(InputText.length(value)).isEqualTo(3);
	}

	@Test
	void 앞뒤_공백을_지운_뒤_센다() {
		assertThat(InputText.require("nickname", "  지우  ", 1, 2)).isEqualTo("지우");
	}

	@Test
	void 범위를_벗어나면_칸_이름과_함께_400이다() {
		assertThatThrownBy(() -> InputText.require("content", "   ", 1, 500)).isInstanceOfSatisfying(ApiException.class,
				exception -> {
					assertThat(exception.errorCode()).isEqualTo(ErrorCode.INVALID_INPUT);
					assertThat(exception.fields()).containsEntry("content", "1~500자로 입력해 주세요.");
				});
		assertThatThrownBy(() -> InputText.require("content", "🎄".repeat(501), 1, 500))
			.isInstanceOf(ApiException.class);
		assertThat(InputText.require("content", "🎄".repeat(500), 1, 500)).hasSize(1000);
	}

	@Test
	void CRLF는_2자가_아니라_1자로_센다() {
		// 499자 + CRLF = 정규화 뒤 500자
		assertThat(InputText.require("content", "가".repeat(250) + "\r\n" + "나".repeat(249), 1, 500)).contains("\n");
	}

	@Test
	void 줄바꿈을_뺀_제어_문자를_지운다() {
		assertThat(InputText.sanitize("가\t나\u0000다\u0007라\u007F마\u0085바")).isEqualTo("가나다라마바");
		assertThat(InputText.sanitize("가\r\n나\r다\n라")).isEqualTo("가\n나\n다\n라");
	}

	@Test
	void 글자_방향_문자를_지운다() {
		assertThat(InputText.sanitize("\u202A가\u202B나\u202C다\u202D라\u202E마")).isEqualTo("가나다라마");
		assertThat(InputText.sanitize("\u2066가\u2067나\u2068다\u2069")).isEqualTo("가나다");
	}

	@Test
	void 이모지를_잇는_ZWJ와_변형_선택자는_남긴다() {
		assertThat(InputText.sanitize("👨‍👩‍👧")).isEqualTo("👨‍👩‍👧");
		assertThat(InputText.sanitize("❤️")).isEqualTo("❤️");
	}

	@Test
	void 지운_뒤에_글자_수를_센다() {
		assertThat(InputText.require("nickname", "지\u202E우" + "\t".repeat(20), 1, 2)).isEqualTo("지우");
	}

	@Test
	void 지운_뒤_비면_400이다() {
		assertThatThrownBy(() -> InputText.require("nickname", "\u202E\t\u0000", 1, 10))
			.isInstanceOfSatisfying(ApiException.class, exception -> {
				assertThat(exception.errorCode()).isEqualTo(ErrorCode.INVALID_INPUT);
				assertThat(exception.fields()).containsKey("nickname");
			});
	}

	@Test
	void 앞뒤_공백_사이의_제어_문자를_지운_뒤_공백도_지운다() {
		assertThat(InputText.require("nickname", " \u0000 지우 \u202E ", 1, 10)).isEqualTo("지우");
	}

}
