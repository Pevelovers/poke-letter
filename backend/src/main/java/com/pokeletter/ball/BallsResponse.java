package com.pokeletter.ball;

import java.util.List;

/**
 * {@code GET /api/v1/balls} 응답.
 *
 * @param pack 활성 캐릭터 팩 ({@code pokemon} 또는 {@code ornament})
 * @param balls 장식용 볼. {@code sort_order} 순
 */
public record BallsResponse(String pack, List<Item> balls) {

	/**
	 * @param ballId PokéAPI 아이템 id
	 * @param name 한국어 이름. 일반 볼과 이름이 겹치는 히스이 볼만 {@code (히스이)}를 붙인다 (POL-CHR-10)
	 */
	public record Item(int ballId, String name, String imageUrl) {

		static Item from(Ball ball) {
			return new Item(ball.getId(), ball.getNameKo(), ball.getImageUrl());
		}

	}

}
