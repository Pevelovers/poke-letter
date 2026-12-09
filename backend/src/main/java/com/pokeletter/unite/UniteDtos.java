package com.pokeletter.unite;

import java.util.List;

/** 유나이트 작별 트리 API의 요청·응답 ({@code docs/api/api-spec.md} 7장). */
public final class UniteDtos {

	private UniteDtos() {
	}

	/**
	 * 유나이트 포켓몬. 이미지 주소는 저장하지 않고 {@code slug}로 만든다 (TD-22).
	 *
	 * @param imageUrl 전신. 포켓몬 선택 화면과 열린 편지에 쓴다
	 * @param stampImageUrl 얼굴 확대. 트리의 우표 장식에 쓴다
	 */
	public record UniteCharacterView(int uniteCharacterId, int dexNo, String name, String slug, String imageUrl,
			String stampImageUrl) {

		static UniteCharacterView from(UniteCharacter character) {
			return new UniteCharacterView(character.getId(), character.getDexNo(), character.getNameKo(),
					character.getSlug(), character.fullImagePath(), character.stampImagePath());
		}

	}

	/** {@code GET /api/v1/unite-characters} 응답. 활성 포켓몬만, 정해진 순서로. */
	public record UniteCharacterList(List<UniteCharacterView> characters) {
	}

	/**
	 * {@code GET /api/v1/unite-tree} 응답. 편지 내용은 없다.
	 *
	 * @param revealed 서버 시각이 공개 시각 이후면 {@code true} (POL-UNI-04)
	 * @param acceptingLetters 접수 마감 전이면 {@code true} (F-UNI-05)
	 * @param closeAt 접수 마감 시각, ISO-8601 KST
	 * @param letterCount 숨기지 않은 편지 수
	 * @param decorations 이 페이지의 우표 장식. 최근 편지부터
	 */
	public record UniteTreeView(boolean revealed, boolean acceptingLetters, String closeAt, long letterCount,
			List<UniteDecoration> decorations, PageInfo page) {
	}

	/**
	 * 트리에 달린 편지 하나 (우표). 작별 편지 쓰기 응답도 이 모양이다.
	 *
	 * @param nickname 작성자 닉네임 (욕설은 가린 값)
	 * @param uniteCharacter 주력 포켓몬. 공개 전에도 보인다 (TD-22)
	 * @param createdAt 보낸 시각, ISO-8601 KST
	 */
	public record UniteDecoration(long letterId, String nickname, UniteCharacterView uniteCharacter,
			String createdAt) {
	}

	/** {@code GET /api/v1/unite-tree/letters/{letterId}} 응답. 공개 후에만 준다. */
	public record UniteLetterView(long letterId, String nickname, String content, UniteCharacterView uniteCharacter,
			String createdAt) {
	}

	/**
	 * {@code POST /api/v1/unite-tree/letters} 요청. 볼이 없다 (TD-22).
	 *
	 * @param requestId 중복 저장 방지 번호. FE가 만든 UUID. 표 전체에서 하나다
	 * @param nickname 1~10자
	 * @param content 1~500자
	 * @param uniteCharacterId 활성 유나이트 포켓몬
	 * @param allowMasking 욕설이 감지되면 가려서 저장해도 되는지. 기본 {@code true} (POL-FLT-07)
	 */
	public record WriteUniteLetterRequest(String requestId, String nickname, String content,
			Integer uniteCharacterId, Boolean allowMasking) {
	}

	/**
	 * @param number 0부터
	 * @param size 요청한 페이지 크기 (1~50)
	 */
	public record PageInfo(int number, int size, int totalPages) {
	}

}
