package com.pokeletter.character;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ShinySpriteTests {

	private static final String BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";

	@Test
	void 기본_스프라이트_경로에_shiny를_더한다() {
		assertThat(ShinySprite.urlOf(BASE + "25.png")).isEqualTo(BASE + "shiny/25.png");
		assertThat(ShinySprite.urlOf(BASE + "10100.png")).isEqualTo(BASE + "shiny/10100.png");
	}

	@Test
	void 형식이_다르면_기본_URL을_그대로_돌려준다() {
		assertThat(ShinySprite.urlOf(BASE + "shiny/25.png")).isEqualTo(BASE + "shiny/25.png");
		assertThat(ShinySprite.urlOf(BASE + "other/home/25.png")).isEqualTo(BASE + "other/home/25.png");
		assertThat(ShinySprite.urlOf("https://example.com/25.png")).isEqualTo("https://example.com/25.png");
	}

}
