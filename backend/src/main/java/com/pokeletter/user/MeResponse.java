package com.pokeletter.user;

/**
 * {@code GET /api/v1/me} 응답.
 *
 * @param provider 로그인 제공자 ({@code google}, {@code kakao}, {@code naver})
 * @param nickname 트리 주인 닉네임. 트리를 만들 때 정하므로 아직 없으면 {@code null}
 * @param tree 내 트리. 없으면 {@code null}
 * @param withdrawalCancelled 이번 로그인에서 탈퇴 신청을 취소했으면 {@code true}. 로그인 뒤 처음 한 번만 {@code true}이고
 * FE는 "탈퇴 신청이 취소되었어요"를 보여 준다 (TD-10)
 * @param pokemonLettersPrivate 나만 보기 또는 미선택이면 true
 * @param pokemonLettersAsked 한 번이라도 설정을 저장했으면 true
 */
public record MeResponse(String provider, String nickname, TreeSummary tree, boolean withdrawalCancelled,
		boolean pokemonLettersPrivate, boolean pokemonLettersAsked) {

	/**
	 * @param treeId 공유 ID ({@code trees.public_id})
	 * @param ownerNickname 트리 주인 닉네임. 화면에는 "{닉네임}의 트리"로 보인다
	 */
	public record TreeSummary(String treeId, String ownerNickname, long messageCount) {
	}

}
