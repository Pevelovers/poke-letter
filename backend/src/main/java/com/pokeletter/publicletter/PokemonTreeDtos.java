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
	 * @param locked 공개 시각과 무관하게, 다른 사람이 쓴 나만 보기 편지면 {@code true}
	 * @param createdAt 보낸 시각, ISO-8601 KST ({@code +09:00})
	 */
	public record LetterDecoration(long letterId, String nickname, BallView ball, boolean mine, boolean locked,
			String createdAt) {
	}

	/**
	 * 쓰기 전에 알려 주는 내 한도 (2026-12-04 결정).
	 *
	 * <p>한도는 3시간 구간(KST 0·3·6·9·12·15·18·21시 시작)마다 새로 센다 (POL-PUB-05, 2026-12-14 #174).
	 *
	 * @param limit 구간마다 보낼 수 있는 공용 편지 수
	 * @param sentInWindow 이번 구간에 보낸 공용 편지 수. 숨긴 편지도 센다
	 * @param sentToThisPokemonInWindow 이번 구간에 이 포켓몬에게 이미 보냈는지
	 * @param windowEndsAt 이번 구간이 끝나는(한도가 다시 채워지는) 시각, ISO-8601 KST
	 * @param replyReserved 이 포켓몬에게 숨기지 않은 편지가 있어 답장이 예약됐는지 (US-14 E3)
	 * @param nicknameRequired 닉네임이 없는 계정이면 {@code true} (POL-PUB-03)
	 */
	public record MyLetterStatus(int limit, long sentInWindow, boolean sentToThisPokemonInWindow,
			String windowEndsAt, boolean replyReserved, boolean nicknameRequired) {
	}

	/**
	 * {@code POST /api/v1/pokemon-trees/{dexNo}/letters} 요청. 닉네임은 계정 닉네임을 쓰고(MR-01), 포켓몬은 트리가
	 * 정한다(MR-02).
	 *
	 * @param requestId 중복 저장 방지 번호. FE가 만든 UUID (POL-PUB-11)
	 * @param content 내용 1~500자
	 * @param ballId 활성 볼
	 * @param allowMasking 욕설이 감지되면 가려서 저장해도 되는지. 기본 {@code true} (POL-PUB-10)
	 */
	public record WriteLetterRequest(String requestId, String content, Integer ballId, Boolean allowMasking) {
	}

	/**
	 * 편지 쓰기 응답. 처음 저장하면 {@code 201}, 같은 {@code requestId}의 재요청이면 {@code 200}이다.
	 *
	 * @param letter 트리에 달린 장식 (내용은 마스킹된 값으로 저장됐다)
	 * @param me 보낸 뒤의 내 한도
	 */
	public record WriteLetterResponse(LetterDecoration letter, MyLetterStatus me) {
	}

	/** {@code GET /api/v1/pokemon-trees/{dexNo}/letters/{letterId}} 응답. 공개 후에만 준다. */
	public record LetterView(long letterId, String nickname, String content, BallView ball, boolean mine,
			String createdAt) {
	}

	/**
	 * {@code GET /api/v1/me/public-letters} 응답 (#406). 내가 보낸 포켓몬 편지, 최근 것부터 10통씩.
	 */
	public record MyLettersView(List<MyLetterView> letters, PageInfo page) {
	}

	/**
	 * 내가 보낸 편지 하나. 보낸 사람은 나라서 닉네임은 없다 ({@code GET /me}의 {@code nickname}).
	 *
	 * @param pokemon 받는 포켓몬 (기본 폼)
	 * @param createdAt 보낸 시각, ISO-8601 KST ({@code +09:00})
	 */
	public record MyLetterView(long letterId, PokemonView pokemon, String content, BallView ball, String createdAt) {
	}

	/**
	 * @param number 0부터
	 * @param size 페이지당 장식 수 (10)
	 */
	public record PageInfo(int number, int size, int totalPages) {
	}

}
