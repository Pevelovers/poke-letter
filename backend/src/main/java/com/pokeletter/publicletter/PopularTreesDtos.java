package com.pokeletter.publicletter;

import java.util.List;

/** {@code GET /api/v1/pokemon-trees/popular} 응답 (명세 6장, #271). */
final class PopularTreesDtos {

	private PopularTreesDtos() {
	}

	/**
	 * @param basis {@code RECENT}(방금 끝난 3시간 구간 기준) 또는 {@code ALL_TIME}(그 구간에 편지가 없어 누적 기준)
	 * @param from 집계 구간 시작. {@code ALL_TIME}이면 {@code null}
	 * @param to 집계 구간 끝. {@code ALL_TIME}이면 {@code null}
	 * @param trees 순위 순, 많아야 5개. 트리가 하나도 없으면 빈 목록
	 */
	record PopularTreesResponse(String basis, String from, String to, List<PopularTree> trees) {
	}

	/**
	 * @param rank 1~3. 같은 편지 수는 같은 순위이고 다음 순위를 건너뛰지 않는다
	 * @param letterCount 누적 보이는 편지 수 (화면 표시용. 순위는 {@code basis}의 편지 수로 매긴다)
	 */
	record PopularTree(int rank, int dexNo, long letterCount) {
	}

}
