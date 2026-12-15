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
	void 암컷_스프라이트는_shiny_아래_female_폴더의_이로치_암컷_그림이다() {
		assertThat(ShinySprite.urlOf(BASE + "female/25.png")).isEqualTo(BASE + "shiny/female/25.png");
		assertThat(ShinySprite.urlOf(BASE + "female/10100.png")).isEqualTo(BASE + "shiny/female/10100.png");
	}

	@Test
	void 이미_이로치이거나_형식이_다른_암컷_주소는_그대로다() {
		assertThat(ShinySprite.urlOf(BASE + "shiny/female/25.png")).isEqualTo(BASE + "shiny/female/25.png");
		assertThat(ShinySprite.urlOf(BASE + "female/extra/25.png")).isEqualTo(BASE + "female/extra/25.png");
	}

	@Test
	void 형식이_다르면_기본_URL을_그대로_돌려준다() {
		assertThat(ShinySprite.urlOf(BASE + "shiny/25.png")).isEqualTo(BASE + "shiny/25.png");
		assertThat(ShinySprite.urlOf(BASE + "other/home/25.png")).isEqualTo(BASE + "other/home/25.png");
		assertThat(ShinySprite.urlOf("https://example.com/25.png")).isEqualTo("https://example.com/25.png");
	}

}
