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
	void 감지된_단어를_같은_길이의_별표로_가린다() {
		assertThat(filter.mask("이건나쁜말이야")).isEqualTo("이건***이야");
		assertThat(filter.mask("so BAD!")).isEqualTo("so ***!");
	}

	@Test
	void 끼워_넣은_특수문자와_숫자도_가리고_공백과_줄바꿈은_남긴다() {
		assertThat(filter.mask("나1쁜.말")).isEqualTo("*****");
		assertThat(filter.mask("나 쁜\n말")).isEqualTo("* *\n*");
	}

	@Test
	void 여러_번_나오면_모두_가린다() {
		assertThat(filter.mask("나쁜말 또 나쁜말")).isEqualTo("*** 또 ***");
	}

	@Test
	void 글자_수가_바뀌지_않는다() {
		String text = "🎄나쁜말🎄";
		String masked = filter.mask(text);

		assertThat(masked).isEqualTo("🎄***🎄");
		assertThat(masked.codePointCount(0, masked.length())).isEqualTo(text.codePointCount(0, text.length()));
	}

	@Test
	void 감지되지_않으면_원문_그대로다() {
		assertThat(filter.mask("메리 크리스마스!")).isEqualTo("메리 크리스마스!");
	}

	@Test
	void 저장소의_사전_파일을_읽는다() {
		ProfanityFilter repository = new ProfanityFilter();

		assertThat(repository.contains("씨발")).isTrue();
		assertThat(repository.mask("씨 발")).isEqualTo("* *");
	}

	@Test
	void 저장소의_사전은_흔한_문장을_막지_않는다() {
		ProfanityFilter repository = new ProfanityFilter();

		// 한 글자 단어와 띄어쓰기를 지우면 생기는 단어를 사전에서 뺐다
		List.of("메리 크리스마스! 새해 복 많이 받아", "남자지만 귀여운 거 좋아해", "의자 위에 선물 놔둘게", "하고자 하는 일 다 잘되길",
				"존재만으로도 고마워", "닥터 피카츄", "시바견 귀여워", "같이 보지 않을래", "호로록 라면", "불이 꺼지지 않게",
				"피에로", "눈나라에서 산타가 와", "다쳐서 아팠지")
			.forEach(text -> assertThat(repository.contains(text)).as(text).isFalse());
	}

}
