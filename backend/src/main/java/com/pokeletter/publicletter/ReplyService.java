package com.pokeletter.publicletter;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.CharacterPack;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.publicletter.PokemonTreeDtos.BallView;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;
import com.pokeletter.publicletter.ReplyDtos.Companion;
import com.pokeletter.publicletter.ReplyDtos.ReplyDecoration;
import com.pokeletter.publicletter.ReplyDtos.ReplyView;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import com.pokeletter.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 포켓몬 답장 (POL-PUB-07~09, TD-24~26). 답장은 따로 저장하지 않는다. 트리 주인이 숨기지 않은 공용 편지를 1통 이상 보낸
 * 포켓몬마다 답장 하나가 있고, 연 기록만 {@code reply_openings}에 남긴다.
 */
@Service
public class ReplyService {

	/** 답장 장식은 항상 몬스터볼이다 (2026-12-04 결정). */
	private static final String REPLY_BALL_KEY = "poke-ball";

	private static final String BASE_FORM = "base";

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final PublicLetterRepository letterRepository;

	private final ReplyOpeningRepository openingRepository;

	private final ReplyTextRepository textRepository;

	private final PackCharacterRepository characterRepository;

	private final BallRepository ballRepository;

	private final TreeRepository treeRepository;

	private final AppProperties appProperties;

	private final Clock clock;

	private final TransactionTemplate transactionTemplate;

	ReplyService(PublicLetterRepository letterRepository, ReplyOpeningRepository openingRepository,
			ReplyTextRepository textRepository, PackCharacterRepository characterRepository,
			BallRepository ballRepository, TreeRepository treeRepository, AppProperties appProperties, Clock clock,
			TransactionTemplate transactionTemplate) {
		this.letterRepository = letterRepository;
		this.openingRepository = openingRepository;
		this.textRepository = textRepository;
		this.characterRepository = characterRepository;
		this.ballRepository = ballRepository;
		this.treeRepository = treeRepository;
		this.appProperties = appProperties;
		this.clock = clock;
		this.transactionTemplate = transactionTemplate;
	}

	/**
	 * 트리 주인의 답장 장식 전부, {@code repliedAt} 오름차순 (같으면 도감 번호 순). 공개 전에는 빈 목록이다. 트리 보기
	 * 트랜잭션 안에서 부른다.
	 */
	@Transactional(readOnly = true)
	public List<ReplyDecoration> decorations(Long ownerId) {
		if (!appProperties.isRevealed(clock.instant())) {
			return List.of();
		}
		List<ReplySource> sources = letterRepository.findReplySources(ownerId);
		if (sources.isEmpty()) {
			return List.of();
		}
		Map<Integer, PokemonView> pokemon = pokemonByDexNo(sources.stream().map(ReplySource::dexNo).toList());
		Map<Integer, ReplyOpening> openings = openingRepository.findAllByIdUserId(ownerId)
			.stream()
			.collect(Collectors.toMap(opening -> opening.getId().getDexNo(), Function.identity()));
		BallView ball = replyBall();
		// 문구 본문을 읽지 않고 목록 전체의 준비 여부를 한꺼번에 확인한다.
		Set<Integer> ready = textRepository.existsByDexNoIsNull() ? pokemon.keySet()
				: textRepository.findReadyDexNos(pokemon.keySet());
		return sources.stream()
			.filter(source -> pokemon.containsKey(source.dexNo()))
			.map(source -> new Reply(source.dexNo(), repliedAt(source.firstLetterAt())))
			.sorted(Comparator.comparing(Reply::repliedAt).thenComparing(Reply::dexNo))
			.map(reply -> new ReplyDecoration(reply.dexNo(), pokemon.get(reply.dexNo()), ball,
					openings.containsKey(reply.dexNo()), ready.contains(reply.dexNo()), formatKst(reply.repliedAt())))
			.toList();
	}

	/**
	 * 트리 옆 포켓몬: 트리 주인이 연 답장 중 지금 숨겨지지 않은 답장의 포켓몬 전부, {@code openedAt} 오름차순 (같으면 도감 번호 순).
	 * 방문자도 받는다 (POL-CMP-08, 09). 편지가 숨겨져 답장이 사라지면 빠지고, 숨김을 되돌리면 다시 들어온다. 서버는 무작위를
	 * 하지 않는다 (POL-CMP-10, 11). 트리 보기 트랜잭션 안에서 부른다.
	 *
	 * <p>트리 보기마다 불리므로 공개 전에는 조회하지 않고, 연 답장이 없으면 쿼리 한 번으로 끝낸다.
	 */
	@Transactional(readOnly = true)
	public List<Companion> companions(Long ownerId) {
		if (!appProperties.isRevealed(clock.instant())) {
			return List.of();
		}
		List<ReplyOpening> openings = openingRepository.findAllByIdUserId(ownerId);
		if (openings.isEmpty()) {
			return List.of();
		}
		Set<Integer> visible = letterRepository.findReplySources(ownerId)
			.stream()
			.map(ReplySource::dexNo)
			.collect(Collectors.toSet());
		List<ReplyOpening> shown = openings.stream()
			.filter(opening -> visible.contains(opening.getId().getDexNo()))
			.sorted(Comparator.comparing(ReplyOpening::getOpenedAt)
				.thenComparing(opening -> opening.getId().getDexNo()))
			.toList();
		if (shown.isEmpty()) {
			return List.of();
		}
		Map<Integer, PokemonView> pokemon = pokemonByDexNo(
				shown.stream().map(opening -> opening.getId().getDexNo()).toList());
		return shown.stream()
			.map(opening -> opening.getId().getDexNo())
			.filter(pokemon::containsKey)
			.map(dexNo -> new Companion(dexNo, pokemon.get(dexNo)))
			.toList();
	}

	/**
	 * 답장 열기. 확인 순서: 트리 있음({@code 404 TREE_NOT_FOUND}) → 트리 주인({@code 403 FORBIDDEN}) → 공개 시각 지남
	 * ({@code 403 NOT_REVEALED}) → 답장 있음({@code 404 REPLY_NOT_FOUND}). 마지막으로 문구를 확인한다 ({@code 409 REPLY_NOT_READY}).
	 *
	 * <p>처음 열 때만 {@code reply_openings}에 적는다. 같은 답장을 동시에 두 번 열면 한쪽이 기본 키에 걸리므로, 그때는 먼저
	 * 적힌 기록을 다시 읽는다. 그래서 몇 번을 불러도 {@code openedAt}은 처음 연 시각이다.
	 */
	public ReplyView open(String publicTreeId, Long viewerId, int dexNo) {
		try {
			return transactionTemplate.execute(status -> openOnce(publicTreeId, viewerId, dexNo));
		}
		catch (DataIntegrityViolationException exception) {
			return transactionTemplate.execute(status -> openOnce(publicTreeId, viewerId, dexNo));
		}
	}

	private ReplyView openOnce(String publicTreeId, Long viewerId, int dexNo) {
		Tree tree = treeRepository.findVisibleByPublicId(publicTreeId)
			.orElseThrow(() -> new ApiException(ErrorCode.TREE_NOT_FOUND));
		User owner = tree.getOwner();
		if (!owner.getId().equals(viewerId)) {
			throw new ApiException(ErrorCode.FORBIDDEN);
		}
		Instant now = clock.instant();
		if (!appProperties.isRevealed(now)) {
			throw new ApiException(ErrorCode.NOT_REVEALED);
		}
		Instant firstLetterAt = letterRepository.findFirstVisibleLetterAt(owner.getId(), dexNo);
		if (firstLetterAt == null) {
			throw new ApiException(ErrorCode.REPLY_NOT_FOUND);
		}
		PokemonView pokemon = pokemonByDexNo(List.of(dexNo)).get(dexNo);
		if (pokemon == null) {
			throw new ApiException(ErrorCode.REPLY_NOT_FOUND);
		}
		String message = text(dexNo, owner.getNickname(), pokemon.name());
		ReplyOpening opening = openingRepository.findById(new ReplyOpening.Key(owner.getId(), dexNo))
			.orElseGet(() -> openingRepository.saveAndFlush(new ReplyOpening(owner.getId(), dexNo, now)));
		return new ReplyView(dexNo, pokemon, message,
				formatKst(repliedAt(firstLetterAt)), formatKst(opening.getOpenedAt()));
	}

	/** 볼 때마다 현재 문구를 쓴다 (POL-PUB-09). 운영자가 문구를 고치면 이미 연 답장도 바뀐다. */
	private String text(int dexNo, String nickname, String pokemonName) {
		String template = textRepository.findByDexNo(dexNo)
			.or(textRepository::findFirstByDexNoIsNullOrderByIdAsc)
			.map(ReplyText::getText)
			.orElseThrow(() -> new ApiException(ErrorCode.REPLY_NOT_READY));
		return template.replace("{nickname}", nickname).replace("{pokemon}", pokemonName);
	}

	/** 공개 전에 보낸 편지의 답장은 공개 시각에, 공개 후에 보낸 편지의 답장은 보낸 즉시 달린다 (MR-05). */
	private Instant repliedAt(Instant firstLetterAt) {
		Instant revealAt = appProperties.revealAt().toInstant();
		return firstLetterAt.isAfter(revealAt) ? firstLetterAt : revealAt;
	}

	/**
	 * 종마다 기본 폼. 대체 팩 표시(오너먼트로 바꾸기)는 #74에서 개인 트리 응답과 함께 붙인다. 지금은 포켓몬 팩만 있다.
	 */
	private Map<Integer, PokemonView> pokemonByDexNo(List<Integer> dexNos) {
		return characterRepository.findAllByPackAndFormAndDexNoIn(CharacterPack.POKEMON.id(), BASE_FORM, dexNos)
			.stream()
			.collect(Collectors.toMap(PackCharacter::getDexNo, ReplyService::toPokemon, (first, second) -> first));
	}

	private static PokemonView toPokemon(PackCharacter character) {
		return new PokemonView(character.getDexNo(), character.getNameKo(), character.getImageUrl(),
				ShinySprite.urlOf(character.getImageUrl()));
	}

	private BallView replyBall() {
		Ball ball = ballRepository.findByItemKey(REPLY_BALL_KEY)
			.orElseThrow(() -> new IllegalStateException("몬스터볼(poke-ball)이 balls에 없다"));
		return new BallView(ball.getId(), ball.getNameKo(), ball.getImageUrl());
	}

	private static String formatKst(Instant time) {
		return time.atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

	private record Reply(int dexNo, Instant repliedAt) {
	}

}
