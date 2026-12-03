package com.pokeletter.character;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

/** DB 컬럼(generation, type1)이 아직 NOT NULL이라 null 케이스는 엔티티를 직접 만들어 변환만 검증한다. */
class CharactersResponseTests {

	@Test
	void 세대와_타입이_없으면_null로_담는다() {
		PackCharacter ornament = new PackCharacter(100, "ornament", 1, "base", "별 오너먼트",
				"https://example.com/star.png", null, null, null, 1);

		CharactersResponse.Item item = CharactersResponse.Item.from(ornament);

		assertThat(item.generation()).isNull();
		assertThat(item.types()).isNull();
		assertThat(item.name()).isEqualTo("별 오너먼트");
		assertThat(item.shinyImageUrl()).isEqualTo("https://example.com/star.png");
	}

	@Test
	void 세대와_타입이_있으면_그대로_담는다() {
		PackCharacter raichu = new PackCharacter(2601, "pokemon", 26, "alola", "라이츄",
				"https://example.com/26.png", (short) 7, "electric", "psychic", 2);

		CharactersResponse.Item item = CharactersResponse.Item.from(raichu);

		assertThat(item.generation()).isEqualTo(7);
		assertThat(item.types()).isEqualTo(List.of("electric", "psychic"));
	}

}
