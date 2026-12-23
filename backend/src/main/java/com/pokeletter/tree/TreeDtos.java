package com.pokeletter.tree;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.pokeletter.publicletter.ReplyDtos.Companion;
import com.pokeletter.publicletter.ReplyDtos.ReplyDecoration;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** 트리 API의 요청·응답 ({@code docs/api/api-spec.md} 3장). */
public final class TreeDtos {

	public record SettingsRequest(
			@Schema(implementation = Boolean.class, requiredMode = Schema.RequiredMode.REQUIRED) Object hideMessageCount) {
	}

	public record Settings(boolean hideMessageCount) {
	}

	@Schema(oneOf = { TreeResponse.class, PrivateTreeResponse.class })
	public sealed interface TreeView permits TreeResponse, PrivateTreeResponse {
	}

	/** 방문자에게 허용된 필드만 둔다. 실제 편지나 페이지 정보는 참조하지 않는다. */
	@Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE,
			requiredProperties = { "treeId", "ownerNickname", "isOwner", "revealed", "acceptingLetters",
					"hideMessageCount", "full", "decorations", "companions" })
	public record PrivateTreeResponse(String treeId, String ownerNickname, @JsonProperty("isOwner") boolean isOwner,
			boolean revealed, boolean acceptingLetters, boolean hideMessageCount, boolean full,
			List<PrivateDecoration> decorations,
			List<Companion> companions) implements TreeView {
	}

	@Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE, requiredProperties = "ball")
	public record PrivateDecoration(DecorationBall ball) {
	}

	private TreeDtos() {
	}

	/**
	 * {@code POST /api/v1/trees} 요청.
	 *
	 * @param nickname 트리 주인 닉네임. 앞뒤 공백을 지운 뒤 1~10자. 계정에 저장하며 바꿀 수 없다 (POL-TRE-02)
	 */
	public record CreateTreeRequest(String nickname) {
	}

	/**
	 * {@code POST /api/v1/trees} 응답.
	 *
	 * @param treeId 공유 ID ({@code trees.public_id}, 영숫자 10자)
	 * @param ownerNickname 트리 주인 닉네임. 화면에는 "{닉네임}의 트리"로 보인다
	 * @param shareUrl 공유 링크 ({@code /t/{treeId}})
	 */
	public record CreateTreeResponse(String treeId, String ownerNickname, String shareUrl) {
	}

	/**
	 * {@code GET /api/v1/trees/{treeId}} 응답. 메시지 내용은 공개 여부와 상관없이 없다 (POL-RVL-03).
	 *
	 * @param isOwner 로그인한 트리 주인이면 {@code true}
	 * @param revealed 서버 시각이 공개 시각 이후면 {@code true} (POL-RVL-02, 04)
	 * @param acceptingLetters 서버 시각이 읽기 전용 시각({@code lettersCloseAt}) 전이면 {@code true}. {@code false}면 편지 쓰기가
	 * {@code 403 LETTERS_CLOSED}다 (POL-END-04, #150)
	 * @param hideMessageCount 주인이 설정한 방문자용 편지 수 비공개 여부
	 * @param messageCount 받은 메시지 수
	 * @param full 메시지가 최대치(200개)면 {@code true} (F-TRE-09)
	 * @param decorations 이 페이지의 장식. 최신순 (POL-TRE-04)
	 * @param companions 트리 옆 포켓몬. 트리 주인이 연 답장 중 숨겨지지 않은 답장의 포켓몬 전부, {@code openedAt} 오름차순. 누구나
	 * 받는다 (POL-CMP-08, 09). 공개 전에는 빈 배열이다
	 * @param replies 포켓몬 답장 장식. 트리 주인에게만 넣고 방문자 응답에는 필드째 없다 (POL-PUB-08). 페이지 없이 전부,
	 * {@code repliedAt} 오름차순. 공개 전에는 빈 배열이다
	 */
	@Schema(requiredProperties = { "messageCount", "page", "decorations", "hideMessageCount", "acceptingLetters" })
	public record TreeResponse(String treeId, String ownerNickname,
			@JsonProperty("isOwner") boolean isOwner, boolean revealed, boolean acceptingLetters, boolean hideMessageCount,
			long messageCount, boolean full,
			List<Decoration> decorations, List<Companion> companions,
			@JsonInclude(JsonInclude.Include.NON_NULL) List<ReplyDecoration> replies, PageInfo page) implements TreeView {
	}

	/**
	 * 트리에 달린 장식 하나 (= 메시지).
	 *
	 * @param nickname 작성자 닉네임 (마스킹된 값)
	 * @param ball 작성자가 고른 볼. 공개 전에도 보인다 (POL-CHR-10)
	 * @param shiny 이로치 당첨 여부. 공개 전에도 준다 (POL-CHR-12)
	 * @param character 공개 전에는 {@code null} (POL-RVL-01). 이로치면 {@code imageUrl}이 이로치 이미지다
	 * @param createdAt 작성 시각, {@code +09:00} 오프셋의 ISO-8601
	 */
	public record Decoration(long messageId, String nickname, DecorationBall ball, boolean shiny,
			TreeCharacter character, String createdAt) {
	}

	public record DecorationBall(int ballId, String name, String imageUrl) {
	}

	public record TreeCharacter(int characterId, String name, String imageUrl) {
	}

	/**
	 * @param number 0부터
	 * @param size 페이지당 장식 수 (10, A-04)
	 */
	public record PageInfo(int number, int size, int totalPages) {
	}

}
