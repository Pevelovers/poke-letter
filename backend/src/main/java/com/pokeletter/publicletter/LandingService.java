package com.pokeletter.publicletter;

import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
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
 * <p>방금 끝난 3시간 구간({@link LetterWindow#previous()})에서 보이는 편지를 가장 많이 받은 포켓몬 트리를 고른다. 그 구간에
 * 편지가 없으면 누적 1등이다. 공동 1등이면 누적 편지 수로 가르고, 그래도 같으면 요청마다 무작위로 하나를 준다.
 *
 * <p>같은 집계로 포켓몬 트리 찾기의 인기 포켓몬(1·1·2·3위 방식 3위까지, 최대 {@value #POPULAR_LIMIT}개)도 만든다 (#271, #286).
 *
 * <p>결과는 구간마다 한 번 세어 다음 구간까지 고정한다. 스케줄러 없이, 새 구간의 첫 요청이 세고 메모리에 둔다(서버가 한 대).
 * 그래서 집계 뒤에 숨겨진 편지는 다음 구간 집계에 반영된다 (TD-03).
 */
@Service
class LandingService {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	/** 인기 포켓몬 순위는 3위까지다. 같은 편지 수는 같은 순위이고 다음 순위를 건너뛰지 않는다 (1·1·2·3위). */
	static final int POPULAR_MAX_RANK = 3;

	/** 인기 포켓몬은 많아야 이만큼 준다. 공동 순위가 많으면 누적 편지 수, 도감 번호 순으로 자른다. */
	static final int POPULAR_LIMIT = 5;

	private final PublicLetterRepository letterRepository;

	private final PokemonTreeService pokemonTreeService;

	private final Clock clock;

	private final AtomicReference<Snapshot> cache = new AtomicReference<>();

	LandingService(PublicLetterRepository letterRepository, PokemonTreeService pokemonTreeService, Clock clock) {
		this.letterRepository = letterRepository;
		this.pokemonTreeService = pokemonTreeService;
		this.clock = clock;
	}

	/**
	 * 한 구간의 집계 결과. {@code candidates}는 공동 1등 도감 번호(누적까지 같은 것), 없으면 빈 목록.
	 * {@code popular}는 포켓몬 트리 찾기의 인기 포켓몬이다.
	 */
	record Snapshot(Instant windowStart, LandingBasis basis, List<Integer> candidates, long letterCount,
			LetterWindow counted, List<PopularTreesDtos.PopularTree> popular) {
	}

	enum LandingBasis {
		RECENT, ALL_TIME
	}

	@Transactional(readOnly = true)
	LandingDtos.LandingResponse landing() {
		Snapshot snapshot = snapshot();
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

	/** 포켓몬 트리 찾기의 인기 포켓몬 ({@code GET /pokemon-trees/popular}, #271). 랜딩과 같은 집계를 쓴다. */
	@Transactional(readOnly = true)
	PopularTreesDtos.PopularTreesResponse popularTrees() {
		Snapshot snapshot = snapshot();
		boolean recent = snapshot.basis() == LandingBasis.RECENT;
		return new PopularTreesDtos.PopularTreesResponse(snapshot.basis().name(),
				recent ? format(snapshot.counted().start()) : null, recent ? format(snapshot.counted().end()) : null,
				snapshot.popular());
	}

	/** 방금 끝난 구간의 집계. 새 구간의 첫 요청이 세고 다음 구간까지 그대로 쓴다. */
	private Snapshot snapshot() {
		LetterWindow counted = LetterWindow.containing(clock.instant()).previous();
		return cache.updateAndGet(
				current -> current != null && current.windowStart().equals(counted.start()) ? current : count(counted));
	}

	/** 테스트가 시각을 바꿔 가며 확인할 수 있게 집계를 비운다. */
	void clearCache() {
		cache.set(null);
	}

	private Snapshot count(LetterWindow counted) {
		List<PokemonTreeCount> allTime = letterRepository.countVisibleByDexNo();
		if (allTime.isEmpty()) {
			return new Snapshot(counted.start(), LandingBasis.ALL_TIME, List.of(), 0, counted, List.of());
		}
		Map<Integer, Long> allTimeByDex = allTime.stream()
			.collect(Collectors.toMap(PokemonTreeCount::dexNo, PokemonTreeCount::letterCount));
		List<PokemonTreeCount> recent = letterRepository.countVisibleByDexNoBetween(counted.start(), counted.end());
		if (!recent.isEmpty()) {
			return new Snapshot(counted.start(), LandingBasis.RECENT, topTied(recent, allTimeByDex::get),
					recent.getFirst().letterCount(), counted, popular(recent, allTimeByDex::get));
		}
		return new Snapshot(counted.start(), LandingBasis.ALL_TIME, topTied(allTime, allTimeByDex::get),
				allTime.getFirst().letterCount(), counted, popular(allTime, allTimeByDex::get));
	}

	/**
	 * 인기 포켓몬 (#271). 편지 수로 1·1·2·3위 방식의 순위를 매겨 3위까지 남기고, 순위 → 누적 편지 수 많은 순 → 도감 번호 순으로
	 * 앞의 {@value #POPULAR_LIMIT}개를 준다. 표시용 편지 수는 누적이다. 목록은 편지 수 많은 순으로 온다.
	 */
	private static List<PopularTreesDtos.PopularTree> popular(List<PokemonTreeCount> counts,
			Function<Integer, Long> allTimeOf) {
		record Ranked(int rank, int dexNo, long allTime) {
		}
		int rank = 0;
		long previous = -1;
		List<Ranked> ranked = new ArrayList<>();
		for (PokemonTreeCount count : counts) {
			if (count.letterCount() != previous) {
				rank++;
				previous = count.letterCount();
			}
			if (rank > POPULAR_MAX_RANK) {
				break;
			}
			ranked.add(new Ranked(rank, count.dexNo(), allTimeOf.apply(count.dexNo())));
		}
		return ranked.stream()
			.sorted(Comparator.comparingInt(Ranked::rank)
				.thenComparing(Comparator.comparingLong(Ranked::allTime).reversed())
				.thenComparingInt(Ranked::dexNo))
			.limit(POPULAR_LIMIT)
			.map(item -> new PopularTreesDtos.PopularTree(item.rank(), item.dexNo(), item.allTime()))
			.toList();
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
