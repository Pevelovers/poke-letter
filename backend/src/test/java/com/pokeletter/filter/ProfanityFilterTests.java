package com.pokeletter.filter;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class ProfanityFilterTests {

	private final ProfanityFilter filter = new ProfanityFilter(List.of("나쁜말", "ㅂㅂ", "Bad"));

	@Test
	void 사전_단어가_들어_있으면_감지한다() {
		assertThat(filter.contains("이건나쁜말이야")).isTrue();
		assertThat(filter.contains("ㅂㅂ")).isTrue();
		assertThat(filter.contains("so BAD")).isTrue();
	}

	@Test
	void 공백_특수문자_숫자를_끼워_넣어도_감지한다() {
		assertThat(filter.contains("나 쁜.말")).isTrue();
		assertThat(filter.contains("나1쁜2말")).isTrue();
		assertThat(filter.contains("ㅂ*ㅂ")).isTrue();
	}

	@Test
	void 사전에_없는_말은_통과한다() {
		assertThat(filter.contains("지우")).isFalse();
		assertThat(filter.contains("나쁜 사람 말고")).isFalse();
	}

	@Test
	void 저장소의_사전_파일을_읽는다() {
		// 사전 내용은 #16에서 채운다. 주석만 있어도 읽기에 실패하지 않아야 한다
		assertThat(new ProfanityFilter().contains("지우")).isFalse();
	}

}
