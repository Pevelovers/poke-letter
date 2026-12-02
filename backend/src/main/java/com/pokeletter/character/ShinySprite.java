package com.pokeletter.character;

/**
 * 이로치 스프라이트 URL. DB에 따로 저장하지 않고 기본 스프라이트 URL에서 만든다 (POL-CHR-12, #73).
 *
 * <p>PokéAPI 스프라이트는 기본 이미지 경로에 {@code shiny/}만 더한 곳에 이로치 이미지를 둔다.
 *
 * <pre>
 * .../sprites/pokemon/25.png → .../sprites/pokemon/shiny/25.png
 * </pre>
 *
 * <p>이로치 그림이 없는 폼은 FE가 이미지 로딩에 실패하면 기본 그림으로 대신한다 (POL-IP-03).
 */
public final class ShinySprite {

	private static final String POKEMON_SPRITE_DIR = "/sprites/pokemon/";

	private ShinySprite() {
	}

	/** 기본 스프라이트 URL의 이로치 URL. 형식이 다르면 기본 URL을 그대로 돌려준다. */
	public static String urlOf(String imageUrl) {
		int dir = imageUrl.lastIndexOf(POKEMON_SPRITE_DIR);
		int file = imageUrl.lastIndexOf('/');
		if (dir < 0 || file != dir + POKEMON_SPRITE_DIR.length() - 1) {
			return imageUrl;
		}
		return imageUrl.substring(0, file + 1) + "shiny" + imageUrl.substring(file);
	}

}
