package com.pokeletter.publicletter;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** 트리 주인이 포켓몬 답장을 처음 연 기록 (TD-09). 포켓몬마다 한 번만 적는다. 이 포켓몬이 트리 옆을 걷는다 (POL-CMP-08). */
@Entity
@Table(name = "reply_openings")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReplyOpening {

	@EmbeddedId
	private Key id;

	@CreationTimestamp
	@Column(name = "opened_at", nullable = false, updatable = false)
	private Instant openedAt;

	public ReplyOpening(Long userId, Integer dexNo) {
		this.id = new Key(userId, dexNo);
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
