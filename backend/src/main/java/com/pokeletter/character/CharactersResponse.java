package com.pokeletter.character;

import java.util.List;

/**
 * {@code GET /api/v1/characters} 응답.
 *
 * @param pack 활성 캐릭터 팩 ({@code pokemon} 또는 {@code ornament})
 * @param characters 선택 가능한 캐릭터. {@code sort_order} 순
 */
public record CharactersResponse(String pack, List<Item> characters) {

	/**
	 * @param characterId 도감 번호 × 100 + 폼 번호
	 * @param form {@code base} 또는 리전폼
	 * @param name 한국어 이름. 리전폼도 원래 이름 그대로다 (POL-CHR-06)
	 * @param generation 폼이 처음 나온 세대 (POL-CHR-07). 대체 팩(ornament)이면 {@code null}
	 * @param types PokéAPI 영문 타입 이름 1~2개. 대체 팩(ornament)이면 {@code null}
	 * @param shinyImageUrl 이로치 스프라이트 (POL-CHR-12)
	 */
	public record Item(int characterId, int dexNo, String form, String name, Integer generation, List<String> types,
			String imageUrl, String shinyImageUrl) {

		static Item from(PackCharacter character) {
			Short generation = character.getGeneration();
			return new Item(character.getId(), character.getDexNo(), character.getForm(), character.getNameKo(),
					generation == null ? null : generation.intValue(), typesOf(character), character.getImageUrl(),
					ShinySprite.urlOf(character.getImageUrl()));
		}

		/** 타입이 없으면(대체 팩) {@code null}을 돌려준다. */
		private static List<String> typesOf(PackCharacter character) {
			if (character.getType1() == null) {
				return null;
			}
			return character.getType2() == null ? List.of(character.getType1())
					: List.of(character.getType1(), character.getType2());
		}

	}

}
