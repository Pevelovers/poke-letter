package com.pokeletter.user;

/**
 * {@code GET /api/v1/me} 응답.
 *
 * @param provider 로그인 제공자 ({@code google}, {@code kakao}, {@code naver})
 * @param nickname 트리 주인 닉네임. 트리를 만들 때 정하므로 아직 없으면 {@code null}
 * @param tree 내 트리. 없으면 {@code null}
 */
public record MeResponse(String provider, String nickname, TreeSummary tree) {

	/**
	 * @param treeId 공유 ID ({@code trees.public_id})
	 * @param ownerNickname 트리 주인 닉네임. 화면에는 "{닉네임} 의 트리"로 보인다
	 */
	public record TreeSummary(String treeId, String ownerNickname, long messageCount) {
	}

}
