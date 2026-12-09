package com.pokeletter.appconfig;

import static org.assertj.core.api.Assertions.assertThat;

import com.pokeletter.character.CharacterPack;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;

class AppPropertiesTests {

	private static final OffsetDateTime REVEAL_AT = OffsetDateTime.parse("2026-12-25T00:00:00+09:00");

	private static final OffsetDateTime CLOSE_AT = OffsetDateTime.parse("2027-01-31T00:00:00+09:00");

	private static final OffsetDateTime UNITE_CLOSE_AT = OffsetDateTime.parse("2027-03-23T09:00:00+09:00");

	@Test
	void 공지가_비어_있거나_공백뿐이면_없는_것으로_본다() {
		assertThat(new AppProperties(REVEAL_AT, CharacterPack.POKEMON, null, CLOSE_AT, UNITE_CLOSE_AT).noticeOrNull()).isNull();
		assertThat(new AppProperties(REVEAL_AT, CharacterPack.POKEMON, "", CLOSE_AT, UNITE_CLOSE_AT).noticeOrNull()).isNull();
		assertThat(new AppProperties(REVEAL_AT, CharacterPack.POKEMON, "   ", CLOSE_AT, UNITE_CLOSE_AT).noticeOrNull()).isNull();
	}

	@Test
	void 읽기_전용_시각부터_편지를_받지_않는다() {
		AppProperties properties = new AppProperties(REVEAL_AT, CharacterPack.POKEMON, null, CLOSE_AT, UNITE_CLOSE_AT);

		assertThat(properties.isAcceptingLetters(CLOSE_AT.toInstant().minusNanos(1000))).isTrue();
		assertThat(properties.isAcceptingLetters(CLOSE_AT.toInstant())).isFalse();
	}

}
