package com.pokeletter.publicletter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 포켓몬 답장 문구 (TD-24). 운영자가 SQL로 추가·수정하므로 앱은 읽기만 한다. {@code dexNo}가 {@code null}이면 공통
 * 문구다. {@code {nickname}}, {@code {pokemon}}을 바꿔 보여 준다.
 */
@Entity
@Table(name = "reply_texts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReplyText {

	@Id
	private Long id;

	@Column(name = "dex_no")
	private Integer dexNo;

	@Column(nullable = false, length = 500)
	private String text;

	@Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
	private Instant updatedAt;

}
