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
 * <p>암컷 그림({@code female/})은 {@code shiny/} 아래에 같은 {@code female/} 폴더로 이로치 암컷 그림을 둔다 (#216).
 *
 * <pre>
 * .../sprites/pokemon/female/25.png → .../sprites/pokemon/shiny/female/25.png
 * </pre>
 *
 * <p>이로치 그림이 없는 폼은 FE가 이미지 로딩에 실패하면 기본 그림으로 대신한다 (POL-IP-03).
 */
public final class ShinySprite {

	private static final String POKEMON_SPRITE_DIR = "/sprites/pokemon/";

	private static final String FEMALE_SPRITE_DIR = "/sprites/pokemon/female/";

	private ShinySprite() {
	}

	/** 기본 스프라이트 URL의 이로치 URL. 형식이 다르면 기본 URL을 그대로 돌려준다. */
	public static String urlOf(String imageUrl) {
		int femaleDir = imageUrl.lastIndexOf(FEMALE_SPRITE_DIR);
		if (femaleDir >= 0 && imageUrl.lastIndexOf('/') == femaleDir + FEMALE_SPRITE_DIR.length() - 1) {
			// .../pokemon/female/25.png → .../pokemon/shiny/female/25.png
			int pokemonDir = femaleDir + POKEMON_SPRITE_DIR.length();
			return imageUrl.substring(0, pokemonDir) + "shiny/" + imageUrl.substring(pokemonDir);
		}
		int dir = imageUrl.lastIndexOf(POKEMON_SPRITE_DIR);
		int file = imageUrl.lastIndexOf('/');
		if (dir < 0 || file != dir + POKEMON_SPRITE_DIR.length() - 1) {
			return imageUrl;
		}
		return imageUrl.substring(0, file + 1) + "shiny" + imageUrl.substring(file);
	}

}
