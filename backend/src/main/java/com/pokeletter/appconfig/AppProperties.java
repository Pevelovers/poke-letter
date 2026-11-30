package com.pokeletter.appconfig;

import com.pokeletter.character.CharacterPack;
import java.time.OffsetDateTime;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 운영 중 환경 변수로 바꾸는 앱 설정.
 *
 * @param revealAt 메시지 일괄 공개 시각 (POL-RVL-01)
 * @param characterPack 활성 캐릭터 팩 (POL-IP-02)
 * @param notice 공지 배너 문구 (F-OPS-03). 비어 있으면 공지 없음
 */
@ConfigurationProperties("pokeletter.app")
public record AppProperties(OffsetDateTime revealAt, CharacterPack characterPack, String notice) {

	/** 공지가 없으면 {@code null}. */
	public String noticeOrNull() {
		return (notice == null || notice.isBlank()) ? null : notice.strip();
	}

}
