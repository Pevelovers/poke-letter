package com.pokeletter.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** 트리 주인 계정. 제공자 고유 ID만 저장한다 (POL-PRV-01). */
@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 10)
	private Provider provider;

	/** 제공자 고유 ID. 로그에 남기지 않는다 (POL-PRV-05). */
	@Column(name = "provider_user_id", nullable = false)
	private String providerUserId;

	/**
	 * 트리 주인 닉네임, 1~10자 (POL-TRE-02). 로그인 직후에는 없고 트리를 만들 때 한 번 정한다. 필터를 통과한 값만
	 * 저장한다 (POL-FLT-06). 화면에는 "{닉네임} 의 트리"로 보인다.
	 */
	@Column(length = 10)
	private String nickname;

	/** 탈퇴 신청 시각. {@code null}이면 정상이고, 값이 있으면 7일 유예 중이다 (POL-PRV-03, TD-10). */
	@Column(name = "withdrawn_at")
	private Instant withdrawnAt;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	public User(Provider provider, String providerUserId) {
		this.provider = provider;
		this.providerUserId = providerUserId;
	}

	/** 닉네임을 정한다. 한 번 정하면 바꿀 수 없다 (POL-TRE-02). */
	public void assignNickname(String nickname) {
		if (this.nickname != null) {
			throw new IllegalStateException("닉네임은 바꿀 수 없다");
		}
		this.nickname = nickname;
	}

}
