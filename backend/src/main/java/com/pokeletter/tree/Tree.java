package com.pokeletter.tree;

import com.pokeletter.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** 크리스마스 트리. 계정당 1개 (POL-TRE-01). */
@Entity
@Table(name = "trees")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Tree {

	/** 트리 하나가 받을 수 있는 메시지 수 (POL-ABU-03). */
	public static final int MAX_MESSAGES = 200;

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	/** 공유 링크 ID, 영숫자 10자 (POL-TRE-03). 내부 id는 URL에 노출하지 않는다. */
	@Column(name = "public_id", nullable = false, unique = true, length = 10)
	private String publicId;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "owner_id", nullable = false, unique = true)
	private User owner;

	@Column(name = "hide_message_count", nullable = false)
	private boolean hideMessageCount;

	void setHideMessageCount(boolean hidden) {
		this.hideMessageCount = hidden;
	}

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	/** 트리 이름은 없다. 화면에는 주인 닉네임({@link User#getNickname()})으로 보인다 (POL-TRE-02). */
	public Tree(String publicId, User owner) {
		this.publicId = publicId;
		this.owner = owner;
	}

}
