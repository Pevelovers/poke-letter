package com.pokeletter.unite;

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

/**
 * 유나이트 작별 편지 (TD-19). 로그인 없이 쓰므로 작성자 계정이 없다 (POL-UNI-01). 볼 대신 주력 포켓몬 얼굴 우표가
 * 트리에 달린다 (TD-22). 닉네임과 내용은 마스킹한 뒤에 저장한다.
 */
@Entity
@Table(name = "unite_letters")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UniteLetter {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	/** 중복 저장 방지 번호. 표 전체에서 하나다. */
	@JdbcTypeCode(SqlTypes.CHAR)
	@Column(name = "request_id", nullable = false, length = 36)
	private String requestId;

	@Column(nullable = false, length = 10)
	private String nickname;

	@Column(nullable = false, length = 500)
	private String content;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "unite_character_id", nullable = false)
	private UniteCharacter uniteCharacter;

	@Column(nullable = false)
	private boolean hidden;

	/** 운영자가 확인한 시각. 값이 있으면 신고가 쌓여도 자동으로 숨기지 않는다 (TD-18). */
	@Column(name = "reviewed_at")
	private Instant reviewedAt;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	public UniteLetter(String requestId, String nickname, String content, UniteCharacter uniteCharacter) {
		this.requestId = requestId;
		this.nickname = nickname;
		this.content = content;
		this.uniteCharacter = uniteCharacter;
	}

	/** 신고가 쌓여 자동으로 숨긴다. 운영자가 확인한 편지는 숨기지 않는다 (POL-RPT, TD-18). */
	public void hideByReports() {
		if (reviewedAt == null) {
			this.hidden = true;
		}
	}

}
