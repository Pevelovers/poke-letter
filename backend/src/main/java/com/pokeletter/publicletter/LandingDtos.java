package com.pokeletter.publicletter;

import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;

/** {@code GET /api/v1/landing} 응답 (명세 6장). */
final class LandingDtos {

	private LandingDtos() {
	}

	/** @param popular 포켓몬 트리가 하나도 없으면 {@code null} */
	record LandingResponse(Popular popular) {
	}

	/**
	 * @param letterCount {@code RECENT}면 그 3시간 구간의 편지 수, {@code ALL_TIME}이면 누적 편지 수
	 * @param basis {@code RECENT}(방금 끝난 3시간 1등) 또는 {@code ALL_TIME}(그 구간에 편지가 없어 누적 1등)
	 * @param from 집계 구간 시작. {@code ALL_TIME}이면 {@code null}
	 * @param to 집계 구간 끝. {@code ALL_TIME}이면 {@code null}
	 */
	record Popular(PokemonView pokemon, long letterCount, String basis, String from, String to) {
	}

}
