package com.pokeletter.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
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

	/** 탈퇴 신청 뒤 실제로 지우기까지 기다리는 기간. 이 안에 로그인하면 복구한다 (POL-PRV-03, TD-10). */
	public static final Duration WITHDRAWAL_GRACE = Duration.ofDays(7);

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
	 * 저장한다 (POL-FLT-06). 화면에는 "{닉네임}의 트리"로 보인다.
	 */
	@Column(length = 10)
	private String nickname;

	/** 탈퇴 신청 시각. {@code null}이면 정상이고, 값이 있으면 7일 유예 중이다 (POL-PRV-03, TD-10). */
	@Column(name = "withdrawn_at")
	private Instant withdrawnAt;

	/** 미선택(null)과 나만 보기(true)는 모두 작성자만 읽을 수 있다. */
	@Column(name = "pokemon_letters_private")
	@Getter(AccessLevel.NONE)
	private Boolean pokemonLettersPrivate;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	public User(Provider provider, String providerUserId) {
		this.provider = provider;
		this.providerUserId = providerUserId;
	}

	public boolean arePokemonLettersPrivate() {
		return !Boolean.FALSE.equals(pokemonLettersPrivate);
	}

	boolean hasChosenPokemonLetterPrivacy() {
		return pokemonLettersPrivate != null;
	}

	void setPokemonLettersPrivate(boolean value) {
		pokemonLettersPrivate = value;
	}

	/** 탈퇴를 신청한다. 이미 신청했으면 처음 시각을 유지한다. */
	public void requestWithdrawal(Instant now) {
		if (this.withdrawnAt == null) {
			this.withdrawnAt = now;
		}
	}

	/** 유예 기간 안에 다시 로그인해 탈퇴 신청을 취소한다. */
	public void cancelWithdrawal() {
		this.withdrawnAt = null;
	}

	public boolean isWithdrawing() {
		return withdrawnAt != null;
	}

	/** 탈퇴 신청 뒤 7일이 지났으면 {@code true}. 이 계정은 복구하지 않고 지운다. */
	public boolean withdrawalExpired(Instant now) {
		return withdrawnAt != null && !now.isBefore(withdrawnAt.plus(WITHDRAWAL_GRACE));
	}

	/** 닉네임을 정한다. 한 번 정하면 바꿀 수 없다 (POL-TRE-02). */
	public void assignNickname(String nickname) {
		if (this.nickname != null) {
			throw new IllegalStateException("닉네임은 바꿀 수 없다");
		}
		this.nickname = nickname;
	}

}
