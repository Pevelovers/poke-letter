package com.pokeletter.appconfig;

import com.pokeletter.character.CharacterPack;
import java.time.Instant;
import java.time.OffsetDateTime;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 운영 중 환경 변수로 바꾸는 앱 설정.
 *
 * @param revealAt 메시지 일괄 공개 시각 (POL-RVL-01)
 * @param characterPack 활성 캐릭터 팩 (POL-IP-02)
 * @param notice 공지 배너 문구 (F-OPS-03). 비어 있으면 공지 없음
 * @param lettersCloseAt 개인·포켓몬 트리가 읽기 전용이 되는 시각 (US-09, MR-19). 이 시각부터 새 편지·새 트리·새 계정을 받지
 * 않는다 (POL-END-04, #150). 유나이트 트리는 따로 정한다
 * @param uniteCloseAt 유나이트 작별 트리가 편지 접수를 닫는 시각 (POL-UNI-04, TD-23)
 */
@ConfigurationProperties("pokeletter.app")
public record AppProperties(OffsetDateTime revealAt, CharacterPack characterPack, String notice,
		OffsetDateTime lettersCloseAt, OffsetDateTime uniteCloseAt) {

	/** {@code 현재 시각 ≥ 공개 시각}이면 공개 (POL-RVL-02). 현재 시각은 서버의 {@code Clock}에서 얻는다 (POL-RVL-04). */
	public boolean isRevealed(Instant now) {
		return !now.isBefore(revealAt.toInstant());
	}

	/** {@code 현재 시각 < 읽기 전용 시각}이면 새 편지·새 트리·새 계정을 받는다 (US-09, #150). */
	public boolean isAcceptingLetters(Instant now) {
		return now.isBefore(lettersCloseAt.toInstant());
	}

	/** {@code 현재 시각 < 유나이트 접수 마감 시각}이면 유나이트 작별 편지를 받는다 (POL-UNI-04). 1/31 읽기 전용과 상관없다. */
	public boolean isAcceptingUniteLetters(Instant now) {
		return now.isBefore(uniteCloseAt.toInstant());
	}

	/** 공지가 없으면 {@code null}. */
	public String noticeOrNull() {
		return (notice == null || notice.isBlank()) ? null : notice.strip();
	}

}
