package com.pokeletter.publicletter;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 트리 주인이 포켓몬 답장을 처음 연 기록 (TD-09). 포켓몬마다 한 번만 적는다. 이 포켓몬이 트리 옆을 걷는다 (POL-CMP-08). */
@Entity
@Table(name = "reply_openings")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReplyOpening {

	@EmbeddedId
	private Key id;

	/** 처음 연 시각. 서버 시계({@code Clock})로 정한다. 다시 열어도 바꾸지 않는다. */
	@Column(name = "opened_at", nullable = false, updatable = false)
	private Instant openedAt;

	public ReplyOpening(Long userId, Integer dexNo) {
		this(userId, dexNo, Instant.now());
	}

	public ReplyOpening(Long userId, Integer dexNo, Instant openedAt) {
		this.id = new Key(userId, dexNo);
		this.openedAt = openedAt.truncatedTo(ChronoUnit.MICROS);
	}

	@Embeddable
	@Getter
	@EqualsAndHashCode
	@NoArgsConstructor(access = AccessLevel.PROTECTED)
	public static class Key implements Serializable {

		@Column(name = "user_id", nullable = false)
		private Long userId;

		/** 답장을 보낸 포켓몬의 기본 종. */
		@Column(name = "dex_no", nullable = false)
		private Integer dexNo;

		public Key(Long userId, Integer dexNo) {
			this.userId = userId;
			this.dexNo = dexNo;
		}

	}

}
