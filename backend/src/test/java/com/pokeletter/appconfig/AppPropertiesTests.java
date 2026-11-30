package com.pokeletter.appconfig;

import static org.assertj.core.api.Assertions.assertThat;

import com.pokeletter.character.CharacterPack;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;

class AppPropertiesTests {

	private static final OffsetDateTime REVEAL_AT = OffsetDateTime.parse("2026-12-25T00:00:00+09:00");

	@Test
	void 공지가_비어_있거나_공백뿐이면_없는_것으로_본다() {
		assertThat(new AppProperties(REVEAL_AT, CharacterPack.POKEMON, null).noticeOrNull()).isNull();
		assertThat(new AppProperties(REVEAL_AT, CharacterPack.POKEMON, "").noticeOrNull()).isNull();
		assertThat(new AppProperties(REVEAL_AT, CharacterPack.POKEMON, "   ").noticeOrNull()).isNull();
	}

}
