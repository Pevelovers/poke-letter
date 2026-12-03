package com.pokeletter.publicletter;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

/** 포켓몬 공용 트리 API의 응답 ({@code docs/api/api-spec.md} 6장). */
public final class PokemonTreeDtos {

	private PokemonTreeDtos() {
	}

	/** {@code GET /api/v1/pokemon-trees} 응답. 편지 수 많은 순, 편지가 없는 포켓몬은 없다. */
	public record PokemonTreeList(List<PokemonTreeItem> trees) {
	}

	public record PokemonTreeItem(int dexNo, long letterCount) {
	}

	/**
	 * 트리를 대표하는 포켓몬. 그 종의 기본 폼이다 (POL-PUB-01).
	 *
	 * @param shinyImageUrl 이로치 이미지. FE가 이미지를 불러오지 못하면 기본 이미지를 쓴다 (POL-IP-03)
	 */
	public record PokemonView(int dexNo, String name, String imageUrl, String shinyImageUrl) {
	}

	public record BallView(int ballId, String name, String imageUrl) {
	}

	/**
	 * {@code GET /api/v1/pokemon-trees/{dexNo}} 응답. 편지 내용은 없다.
	 *
	 * @param revealed 서버 시각이 공개 시각 이후면 {@code true} (POL-PUB-06)
	 * @param acceptingLetters 읽기 전용 시각 전이면 {@code true} (US-09)
	 * @param letterCount 보이는 편지 수. 0이면 아직 트리가 없다 (MR-10)
	 * @param decorations 이 페이지의 장식. 최근 편지부터 (US-16)
	 * @param me 로그인했을 때만 있다
	 */
	public record PokemonTreeView(PokemonView pokemon, boolean revealed, boolean acceptingLetters, long letterCount,
			List<LetterDecoration> decorations, @JsonInclude(JsonInclude.Include.NON_NULL) MyLetterStatus me,
			PageInfo page) {
	}

	/**
	 * 트리에 달린 편지 하나.
	 *
	 * @param nickname 작성자 계정 닉네임 (MR-01)
	 * @param mine 로그인한 사람이 쓴 편지면 {@code true}
	 * @param createdAt 보낸 시각, ISO-8601 KST ({@code +09:00})
	 */
	public record LetterDecoration(long letterId, String nickname, BallView ball, boolean mine, String createdAt) {
	}

	/**
	 * 쓰기 전에 알려 주는 내 한도 (2026-12-04 결정).
	 *
	 * @param sentToday 오늘(KST 자정 기준) 보낸 공용 편지 수. 숨긴 편지도 센다
	 * @param sentToThisPokemonToday 오늘 이 포켓몬에게 이미 보냈는지
	 * @param replyReserved 이 포켓몬에게 숨기지 않은 편지가 있어 답장이 예약됐는지 (US-14 E3)
	 * @param nicknameRequired 닉네임이 없는 계정이면 {@code true} (POL-PUB-03)
	 */
	public record MyLetterStatus(int dailyLimit, long sentToday, boolean sentToThisPokemonToday,
			boolean replyReserved, boolean nicknameRequired) {
	}

	/** {@code GET /api/v1/pokemon-trees/{dexNo}/letters/{letterId}} 응답. 공개 후에만 준다. */
	public record LetterView(long letterId, String nickname, String content, BallView ball, boolean mine,
			String createdAt) {
	}

	/**
	 * @param number 0부터
	 * @param size 페이지당 장식 수 (10)
	 */
	public record PageInfo(int number, int size, int totalPages) {
	}

}
