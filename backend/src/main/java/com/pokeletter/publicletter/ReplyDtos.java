package com.pokeletter.publicletter;

import com.pokeletter.publicletter.PokemonTreeDtos.BallView;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;
import io.swagger.v3.oas.annotations.media.Schema;

/** 포켓몬 답장 API의 응답 ({@code docs/api/api-spec.md} 6장 "내 트리의 답장", "답장 열기"). */
public final class ReplyDtos {

	private ReplyDtos() {
	}

	/**
	 * 트리 주인의 트리에 달린 답장 장식 하나. {@code GET /api/v1/trees/{treeId}}의 {@code replies} 항목이다. 문구는 없다.
	 *
	 * @param ball 항상 몬스터볼 (2026-12-04 결정)
	 * @param opened 트리 주인이 이 답장을 열었는지
	 * @param ready 지금 열 수 있는 문구가 있는지
	 * @param repliedAt max(공개 시각, 이 포켓몬에게 보낸 숨기지 않은 편지 중 가장 이른 시각), ISO-8601 KST
	 */
	public record ReplyDecoration(int dexNo, PokemonView pokemon, BallView ball, boolean opened,
			@Schema(description = "고유 답장 또는 공통 문구가 있으면 true") boolean ready, String repliedAt) {
	}

	/**
	 * {@code POST /api/v1/trees/{treeId}/replies/{dexNo}/open} 응답.
	 *
	 * @param text 이 포켓몬의 고유 답장, 없으면 공통 문구. {@code {nickname}}, {@code {pokemon}}을 바꾼 값 (POL-PUB-09)
	 * @param openedAt 처음 연 시각. 다시 열어도 같다
	 */
	public record ReplyView(int dexNo, PokemonView pokemon, String text, String repliedAt, String openedAt) {
	}

	/**
	 * 트리 옆 포켓몬 하나. {@code GET /api/v1/trees/{treeId}}의 {@code companions} 항목이다 (POL-CMP-08~12). 6마리 고르기와
	 * 이로치는 FE가 새로고침마다 뽑는다.
	 */
	public record Companion(int dexNo, PokemonView pokemon) {
	}

}
