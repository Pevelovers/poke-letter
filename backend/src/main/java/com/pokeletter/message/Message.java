package com.pokeletter.message;

import com.pokeletter.ball.Ball;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.tree.Tree;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** 메시지 = 트리에 달리는 장식. 닉네임과 내용은 마스킹한 뒤에 저장한다 (POL-FLT-03). */
@Entity
@Table(name = "messages")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Message {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "tree_id", nullable = false)
	private Tree tree;

	/**
	 * 중복 저장 방지 번호(멱등성 키). FE가 만든 UUID 문자열이며 같은 트리 안에서 하나다 (#81). 사람을 식별하는 값이 아니다.
	 */
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(name = "request_id", nullable = false, length = 36)
	private String requestId;

	@Column(nullable = false, length = 10)
	private String nickname;

	@Column(nullable = false, length = 500)
	private String content;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "character_id", nullable = false)
	private PackCharacter character;

	/** 이로치 당첨 (POL-CHR-12). FE가 확인 창에서 뽑은 결과이고 공개 전에도 트리에 반짝임으로 보인다. */
	@Column(nullable = false)
	private boolean shiny;

	/** 장식으로 달리는 볼. 작성자가 고른다. 12/25 전에도 트리에 보인다. */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "ball_id", nullable = false)
	private Ball ball;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	public Message(Tree tree, String requestId, String nickname, String content, PackCharacter character,
			boolean shiny, Ball ball) {
		this.tree = tree;
		this.requestId = requestId;
		this.nickname = nickname;
		this.content = content;
		this.character = character;
		this.shiny = shiny;
		this.ball = ball;
	}

}
