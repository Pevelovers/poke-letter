package com.pokeletter.publicletter;

import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 랜딩 인기 트리 (POL-LND-01·02, F-LND-01, #111).
 *
 * <p>방금 끝난 6시간 구간({@link LetterWindow#previous()})에서 보이는 편지를 가장 많이 받은 포켓몬 트리를 고른다. 그 구간에
 * 편지가 없으면 누적 1등이다. 공동 1등이면 누적 편지 수로 가르고, 그래도 같으면 요청마다 무작위로 하나를 준다.
 *
 * <p>결과는 구간마다 한 번 세어 다음 구간까지 고정한다. 스케줄러 없이, 새 구간의 첫 요청이 세고 메모리에 둔다(서버가 한 대).
 * 그래서 집계 뒤에 숨겨진 편지는 다음 구간 집계에 반영된다 (TD-03).
 */
@Service
class LandingService {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final PublicLetterRepository letterRepository;

	private final PokemonTreeService pokemonTreeService;

	private final Clock clock;

	private final AtomicReference<Snapshot> cache = new AtomicReference<>();

	LandingService(PublicLetterRepository letterRepository, PokemonTreeService pokemonTreeService, Clock clock) {
		this.letterRepository = letterRepository;
		this.pokemonTreeService = pokemonTreeService;
		this.clock = clock;
	}

	/** 한 구간의 집계 결과. {@code candidates}는 공동 1등 도감 번호(누적까지 같은 것), 없으면 빈 목록. */
	record Snapshot(Instant windowStart, LandingBasis basis, List<Integer> candidates, long letterCount,
			LetterWindow counted) {
	}

	enum LandingBasis {
		RECENT, ALL_TIME
	}

	@Transactional(readOnly = true)
	LandingDtos.LandingResponse landing() {
		LetterWindow counted = LetterWindow.containing(clock.instant()).previous();
		Snapshot snapshot = cache.updateAndGet(
				current -> current != null && current.windowStart().equals(counted.start()) ? current : count(counted));
		if (snapshot.candidates().isEmpty()) {
			return new LandingDtos.LandingResponse(null);
		}
		int dexNo = snapshot.candidates()
			.get(ThreadLocalRandom.current().nextInt(snapshot.candidates().size()));
		PokemonView pokemon = pokemonTreeService.pokemon(dexNo);
		boolean recent = snapshot.basis() == LandingBasis.RECENT;
		return new LandingDtos.LandingResponse(new LandingDtos.Popular(pokemon, snapshot.letterCount(),
				snapshot.basis().name(), recent ? format(snapshot.counted().start()) : null,
				recent ? format(snapshot.counted().end()) : null));
	}

	/** 테스트가 시각을 바꿔 가며 확인할 수 있게 집계를 비운다. */
	void clearCache() {
		cache.set(null);
	}

	private Snapshot count(LetterWindow counted) {
		List<PokemonTreeCount> allTime = letterRepository.countVisibleByDexNo();
		if (allTime.isEmpty()) {
			return new Snapshot(counted.start(), LandingBasis.ALL_TIME, List.of(), 0, counted);
		}
		Map<Integer, Long> allTimeByDex = allTime.stream()
			.collect(Collectors.toMap(PokemonTreeCount::dexNo, PokemonTreeCount::letterCount));
		List<PokemonTreeCount> recent = letterRepository.countVisibleByDexNoBetween(counted.start(), counted.end());
		if (!recent.isEmpty()) {
			return new Snapshot(counted.start(), LandingBasis.RECENT, topTied(recent, allTimeByDex::get),
					recent.getFirst().letterCount(), counted);
		}
		return new Snapshot(counted.start(), LandingBasis.ALL_TIME, topTied(allTime, allTimeByDex::get),
				allTime.getFirst().letterCount(), counted);
	}

	/** 편지 수 1등들 중에서 누적 편지 수가 가장 많은 것들 (POL-LND-02). 목록은 편지 수 많은 순으로 온다. */
	private static List<Integer> topTied(List<PokemonTreeCount> counts, Function<Integer, Long> allTimeOf) {
		long top = counts.getFirst().letterCount();
		List<Integer> first = counts.stream().filter(c -> c.letterCount() == top).map(PokemonTreeCount::dexNo).toList();
		long bestAllTime = first.stream().mapToLong(allTimeOf::apply).max().orElse(0);
		return first.stream().filter(dex -> allTimeOf.apply(dex) == bestAllTime).toList();
	}

	private static String format(Instant time) {
		return time.atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

}
