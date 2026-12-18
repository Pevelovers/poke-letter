package com.pokeletter.message;

import java.util.List;

/** 메시지 API의 요청·응답 ({@code docs/api/api-spec.md} 4장). */
public final class MessageDtos {

	private MessageDtos() {
	}

	/**
	 * {@code POST /api/v1/trees/{treeId}/messages} 요청.
	 *
	 * @param requestId 중복 저장 방지 번호. FE가 만든 UUID (#81)
	 * @param nickname 작성자 닉네임 1~10자 (POL-MSG-01)
	 * @param content 내용 1~500자 (POL-MSG-02)
	 * @param characterId 활성 팩의 활성 캐릭터
	 * @param shiny FE가 뽑은 이로치 당첨 결과. 기본 {@code false} (POL-CHR-12)
	 * @param ballId 활성 볼 (POL-CHR-10)
	 * @param allowMasking 욕설이 감지되면 가려서 저장해도 되는지. 기본 {@code true} (POL-FLT-07)
	 */
	public record CreateMessageRequest(String requestId, String nickname, String content, Integer characterId,
			Boolean shiny, Integer ballId, Boolean allowMasking) {
	}

	/**
	 * 보낸 메시지. 닉네임은 마스킹된 값이다.
	 *
	 * @param character 항상 있다. 이로치면 {@code imageUrl}이 이로치 이미지다
	 */
	public record CreateMessageResponse(long messageId, String nickname, BallView ball, boolean shiny,
			CharacterView character) {
	}

	/**
	 * 트리 주인이 여는 메시지 하나. 공개 후에만 준다 (POL-RVL-01, 03).
	 *
	 * @param character 이로치면 {@code imageUrl}이 이로치 이미지다
	 * @param createdAt 보낸 시각, ISO-8601 KST ({@code +09:00})
	 */
	public record MessageView(long messageId, String nickname, String content, boolean shiny,
			CharacterView character, BallView ball, String createdAt) {
	}

	/** {@code GET /api/v1/trees/{treeId}/messages} 응답. 최신순 (POL-TRE-04). */
	public record MessagePage(List<MessageView> messages, PageInfo page) {
	}

	public record PageInfo(int number, int size, int totalPages) {
	}

	/**
	 * {@code GET /api/v1/trees/{treeId}/collection} 응답. 받은 포켓몬 모아보기 (F-CHR-03, POL-CHR-05).
	 * 트리당 편지가 최대 200통이라 페이지를 나누지 않는다.
	 *
	 * @param items 도감 순서({@code characters.sort_order})로, 같은 포켓몬이면 일반이 이로치보다 앞이다
	 * @param distinctCount 묶음 수. 이로치는 따로 센다 (POL-CHR-12)
	 */
	public record CollectionView(List<CollectionItem> items, int distinctCount) {
	}

	/**
	 * 같은 캐릭터·이로치 여부로 묶은 받은 포켓몬 하나.
	 *
	 * @param character 이로치면 {@code imageUrl}이 이로치 이미지다
	 * @param times 받은 편지 수
	 * @param senders 편지마다 보낸 사람 닉네임, 받은 순. 같은 닉네임도 합치지 않아 개수가 {@code times}와 같다
	 * @param firstReceivedAt 처음 받은 시각, ISO-8601 KST ({@code +09:00})
	 */
	public record CollectionItem(CharacterView character, boolean shiny, int times, List<String> senders,
			String firstReceivedAt) {
	}

	public record BallView(int ballId, String name, String imageUrl) {
	}

	public record CharacterView(int characterId, String name, String imageUrl) {
	}

}
