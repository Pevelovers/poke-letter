package com.pokeletter.unite;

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

/** 유나이트 편지 신고 (TD-17). 같은 사람의 중복 신고는 1건이다 (POL-RPT-02). 사유는 받지 않는다. */
@Entity
@Table(name = "unite_letter_reports")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UniteLetterReport {

	@EmbeddedId
	private Key id;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	public UniteLetterReport(Long uniteLetterId, Long reporterId) {
		this.id = new Key(uniteLetterId, reporterId);
	}

	@Embeddable
	@Getter
	@EqualsAndHashCode
	@NoArgsConstructor(access = AccessLevel.PROTECTED)
	public static class Key implements Serializable {

		@Column(name = "unite_letter_id", nullable = false)
		private Long uniteLetterId;

		/** 신고한 회원. 로그인한 회원만 신고한다 (POL-RPT-01). */
		@Column(name = "reporter_id", nullable = false)
		private Long reporterId;

		public Key(Long uniteLetterId, Long reporterId) {
			this.uniteLetterId = uniteLetterId;
			this.reporterId = reporterId;
		}

	}

}
