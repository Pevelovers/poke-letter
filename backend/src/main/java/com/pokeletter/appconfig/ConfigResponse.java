package com.pokeletter.appconfig;

import java.util.List;

/**
 * {@code GET /api/v1/config} 응답. 시각은 {@code +09:00} 오프셋의 ISO-8601 문자열이다.
 *
 * @param revealAt 메시지 일괄 공개 시각
 * @param serverTime 서버 현재 시각. FE는 남은 시간 표시에만 쓰고, 공개 여부는 서버가 판단한다 (POL-RVL-04)
 * @param loginProviders 켜진 로그인 제공자 (POL-ACC-02)
 * @param characterPack {@code pokemon} 또는 {@code ornament} (POL-IP-02)
 * @param notice 공지 배너 문구. 없으면 {@code null} (F-OPS-03)
 * @param uniteCloseAt 유나이트 작별 트리 접수 마감 시각 (POL-UNI-04)
 */
public record ConfigResponse(String revealAt, String serverTime, List<String> loginProviders, String characterPack,
		String notice, String uniteCloseAt) {
}
