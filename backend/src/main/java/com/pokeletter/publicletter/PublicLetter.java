package com.pokeletter.publicletter;

import com.pokeletter.ball.Ball;
import com.pokeletter.user.User;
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
import java.time.temporal.ChronoUnit;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * 포켓몬 공용 트리 편지 (TD-02). 로그인한 회원이 포켓몬에게 쓰고, 공개 후 누구나 읽는다. 작성자 닉네임은 계정 닉네임을
 * 쓴다 (MR-01). 내용은 마스킹한 뒤에 저장한다.
 */
@Entity
@Table(name = "public_letters")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PublicLetter {

	/** 한 사람이 3시간 구간({@link LetterWindow})마다 보낼 수 있는 공용 편지 수 (POL-PUB-05, #174). */
	public static final int WINDOW_LIMIT = 3;

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "author_id", nullable = false)
	private User author;

	/** 받는 포켓몬의 기본 종(도감 번호) (POL-PUB-01). */
	@Column(name = "dex_no", nullable = false)
	private Integer dexNo;

	@Column(nullable = false, length = 500)
	private String content;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "ball_id", nullable = false)
	private Ball ball;

	/** 중복 저장 방지 번호. 같은 작성자 안에서 하나다 (POL-PUB-11). */
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(name = "request_id", nullable = false, length = 36)
	private String requestId;

	/** 신고 5건이면 자동으로, 또는 운영자가 SQL로 숨긴다. 되돌릴 수 있다 (POL-RPT). */
	@Column(nullable = false)
	private boolean hidden;

	/** 운영자가 확인한 시각. 값이 있으면 신고가 쌓여도 자동으로 숨기지 않는다 (TD-18). */
	@Column(name = "reviewed_at")
	private Instant reviewedAt;

	/** 서버 시계({@code Clock})로 정한다. 구간 한도의 시각과 같은 시계를 쓰기 위해서다 (POL-PUB-05). */
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	public PublicLetter(User author, Integer dexNo, String content, Ball ball, String requestId) {
		this(author, dexNo, content, ball, requestId, Instant.now().truncatedTo(ChronoUnit.MICROS));
	}

	public PublicLetter(User author, Integer dexNo, String content, Ball ball, String requestId, Instant createdAt) {
		this.createdAt = createdAt;
		this.author = author;
		this.dexNo = dexNo;
		this.content = content;
		this.ball = ball;
		this.requestId = requestId;
	}

	/** 신고가 쌓여 자동으로 숨긴다. 운영자가 확인한 편지는 숨기지 않는다 (POL-RPT, TD-18). */
	public void hideByReports() {
		if (reviewedAt == null) {
			this.hidden = true;
		}
	}

}
