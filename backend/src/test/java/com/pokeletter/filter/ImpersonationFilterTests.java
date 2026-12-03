package com.pokeletter.filter;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ImpersonationFilterTests {

	private final ImpersonationFilter filter = new ImpersonationFilter();

	@Test
	void 사칭_단어가_들어_있으면_감지한다() {
		assertThat(filter.contains("운영자")).isTrue();
		assertThat(filter.contains("진짜관리자")).isTrue();
		assertThat(filter.contains("포케레터공지")).isTrue();
	}

	@Test
	void 대소문자_공백_특수문자_숫자를_무시한다() {
		assertThat(filter.contains("ADMIN")).isTrue();
		assertThat(filter.contains("Ad min")).isTrue();
		assertThat(filter.contains("운_영_자")).isTrue();
		assertThat(filter.contains("운1영2자")).isTrue();
	}

	@Test
	void 악센트와_전각_문자를_무시한다() {
		assertThat(filter.contains("PokéLetter")).isTrue();
		assertThat(filter.contains("ＡＤＭＩＮ")).isTrue();
	}

	@Test
	void 일반_닉네임은_통과한다() {
		assertThat(filter.contains("지우")).isFalse();
		assertThat(filter.contains("피카츄친구")).isFalse();
		assertThat(filter.contains("운동하는자")).isFalse();
		assertThat(filter.contains("🎄산타")).isFalse();
	}

}
