package com.pokeletter.publicletter;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.CharacterPack;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.filter.ProfanityFilter;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.global.input.InputText;
import com.pokeletter.publicletter.PokemonTreeDtos.BallView;
import com.pokeletter.publicletter.PokemonTreeDtos.LetterDecoration;
import com.pokeletter.publicletter.PokemonTreeDtos.LetterView;
import com.pokeletter.publicletter.PokemonTreeDtos.MyLetterStatus;
import com.pokeletter.publicletter.PokemonTreeDtos.MyLetterView;
import com.pokeletter.publicletter.PokemonTreeDtos.MyLettersView;
import com.pokeletter.publicletter.PokemonTreeDtos.PageInfo;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeItem;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeList;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeView;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;
import com.pokeletter.publicletter.PokemonTreeDtos.WriteLetterRequest;
import com.pokeletter.publicletter.PokemonTreeDtos.WriteLetterResponse;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 포켓몬 공용 트리 목록·보기·편지 열기·편지 쓰기 (명세 6장). 트리는 따로 저장하지 않고, 보이는 편지가 1통 이상인 기본 종이 곧
 * 트리다 (POL-PUB-01, 02).
 */
@Service
class PokemonTreeService {

	/** 장식 페이지당 개수. 개인 트리와 같다. */
	static final int PAGE_SIZE = 10;

	static final int MAX_CONTENT_LENGTH = 500;

	private static final String BASE_FORM = "base";

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final PublicLetterRepository letterRepository;

	private final PackCharacterRepository characterRepository;

	private final UserRepository userRepository;

	private final BallRepository ballRepository;

	private final ProfanityFilter profanityFilter;

	private final AppProperties appProperties;

	private final Clock clock;

	private final TransactionTemplate transactionTemplate;

	PokemonTreeService(PublicLetterRepository letterRepository, PackCharacterRepository characterRepository,
			UserRepository userRepository, BallRepository ballRepository, ProfanityFilter profanityFilter,
			AppProperties appProperties, Clock clock, TransactionTemplate transactionTemplate) {
		this.letterRepository = letterRepository;
		this.characterRepository = characterRepository;
		this.userRepository = userRepository;
		this.ballRepository = ballRepository;
		this.profanityFilter = profanityFilter;
		this.appProperties = appProperties;
		this.clock = clock;
		this.transactionTemplate = transactionTemplate;
	}

	/** 쓴 결과. {@code created}가 {@code false}면 같은 요청 번호로 이미 저장된 편지다. */
	record WriteResult(WriteLetterResponse response, boolean created) {
	}

	/**
	 * 포켓몬에게 편지 쓰기 (TD-16). 처리 순서:
	 * <ol>
	 * <li>읽기 전용 시각 이후면 {@code 403 LETTERS_CLOSED} (US-09)
	 * <li>입력 검증 → 닉네임 확인({@code 409 NICKNAME_REQUIRED}) → 볼·포켓몬 확인 → 욕설 필터
	 * <li>사용자 행 잠금. 같은 사람의 동시 요청이 한도를 함께 넘지 않게 한다
	 * <li>같은 요청 번호로 저장된 편지가 있으면 그 편지 ({@code 200}, 한도를 세지 않는다)
	 * <li>3시간 구간마다 3통({@code 409 LETTER_LIMIT}) → 같은 포켓몬 구간마다 1통({@code 409 POKEMON_LETTER_LIMIT}).
	 * 숨긴 편지도 센다
	 * <li>저장 ({@code 201})
	 * </ol>
	 */
	WriteResult write(int dexNo, Long userId, WriteLetterRequest request) {
		if (!appProperties.isAcceptingLetters(clock.instant())) {
			throw new ApiException(ErrorCode.LETTERS_CLOSED);
		}
		String requestId = InputText.requireRequestId(request.requestId());
		String content = InputText.require("content", request.content(), 1, MAX_CONTENT_LENGTH);
		Integer ballId = InputText.requireValue("ballId", request.ballId());

		User author = activeUser(userId);
		if (author.getNickname() == null) {
			throw new ApiException(ErrorCode.NICKNAME_REQUIRED);
		}
		Ball ball = ballRepository.findByIdAndActiveTrue(ballId)
			.orElseThrow(() -> new ApiException(ErrorCode.BALL_NOT_FOUND));
		pokemon(dexNo);
		if (Boolean.FALSE.equals(request.allowMasking()) && profanityFilter.contains(content)) {
			// 감지된 단어는 넣지 않는다 (POL-FLT-07)
			throw new ApiException(ErrorCode.INAPPROPRIATE_CONTENT, Map.of("content", "부적절한 표현이 있어요."));
		}
		String maskedContent = profanityFilter.mask(content);

		return transactionTemplate.execute(status -> {
			User locked = userRepository.findByIdForUpdate(userId)
				.orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
			Instant now = clock.instant();
			var existing = letterRepository.findByAuthorIdAndRequestId(userId, requestId);
			if (existing.isPresent()) {
				PublicLetter letter = existing.get();
				return new WriteResult(new WriteLetterResponse(toDecoration(letter, userId),
						myStatus(userId, letter.getDexNo(), now)), false);
			}
			Instant windowStart = LetterWindow.containing(now).start();
			if (letterRepository.countByAuthorIdAndCreatedAtGreaterThanEqual(userId,
					windowStart) >= PublicLetter.WINDOW_LIMIT) {
				throw new ApiException(ErrorCode.LETTER_LIMIT);
			}
			if (letterRepository.existsByAuthorIdAndDexNoAndCreatedAtGreaterThanEqual(userId, dexNo, windowStart)) {
				throw new ApiException(ErrorCode.POKEMON_LETTER_LIMIT);
			}
			PublicLetter saved = letterRepository.saveAndFlush(new PublicLetter(locked, dexNo, maskedContent, ball,
					requestId, now.truncatedTo(ChronoUnit.MICROS)));
			return new WriteResult(new WriteLetterResponse(toDecoration(saved, userId), myStatus(userId, dexNo, now)),
					true);
		});
	}

	/** 탈퇴 유예 중인 계정의 남은 세션은 로그인하지 않은 것으로 본다 ({@code GET /me}와 같다). */
	private User activeUser(Long userId) {
		return userRepository.findById(userId)
			.filter(user -> !user.isWithdrawing())
			.orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
	}

	@Transactional(readOnly = true)
	PokemonTreeList list() {
		return new PokemonTreeList(letterRepository.countVisibleByDexNo()
			.stream()
			.map(count -> new PokemonTreeItem(count.dexNo(), count.letterCount()))
			.toList());
	}

	/**
	 * 트리 보기. 편지가 없는 포켓몬도 빈 트리로 준다 (MR-10).
	 *
	 * @param viewerId 로그인한 사용자. 로그인하지 않았으면 {@code null}
	 */
	@Transactional(readOnly = true)
	PokemonTreeView view(int dexNo, Long viewerId, int page) {
		PokemonView pokemon = pokemon(dexNo);
		Instant now = clock.instant();
		Page<PublicLetter> letters = letterRepository.findVisibleByDexNo(dexNo, PageRequest.of(page, PAGE_SIZE));
		return new PokemonTreeView(pokemon, appProperties.isRevealed(now), appProperties.isAcceptingLetters(now),
				letters.getTotalElements(),
				letters.stream().map(letter -> toDecoration(letter, viewerId)).toList(),
				viewerId == null ? null : myStatus(viewerId, dexNo, now),
				new PageInfo(page, PAGE_SIZE, letters.getTotalPages()));
	}

	/** 공개 시각, 이 트리에 보이는 편지인지, 작성자의 공개 설정 순서로 확인한다. */
	@Transactional(readOnly = true)
	LetterView open(int dexNo, long letterId, Long viewerId) {
		if (!appProperties.isRevealed(clock.instant())) {
			throw new ApiException(ErrorCode.NOT_REVEALED);
		}
		PublicLetter letter = letterRepository.findVisible(letterId, dexNo)
			.orElseThrow(() -> new ApiException(ErrorCode.LETTER_NOT_FOUND));
		if (isLocked(letter, viewerId)) {
			throw new ApiException(ErrorCode.LETTER_PRIVATE);
		}
		return new LetterView(letter.getId(), letter.getAuthor().getNickname(), letter.getContent(),
				toBall(letter.getBall()), isMine(letter, viewerId), formatKst(letter.getCreatedAt()));
	}

	/**
	 * 내가 보낸 편지 (#406). 편지 열기와 같이 공개 전에는 {@code 403 NOT_REVEALED}이고, 숨긴 편지는 넣지 않는다. 내 편지라서
	 * 나만 보기 설정과 상관없이 모두 준다.
	 */
	@Transactional(readOnly = true)
	MyLettersView mine(long userId, int page) {
		if (!appProperties.isRevealed(clock.instant())) {
			throw new ApiException(ErrorCode.NOT_REVEALED);
		}
		Page<PublicLetter> letters = letterRepository.findMineNotHidden(userId, PageRequest.of(page, PAGE_SIZE));
		Map<Integer, PokemonView> pokemon = characterRepository
			.findAllByPackAndFormAndDexNoIn(CharacterPack.POKEMON.id(), BASE_FORM,
					letters.stream().map(PublicLetter::getDexNo).distinct().toList())
			.stream()
			.collect(Collectors.toMap(PackCharacter::getDexNo, PokemonTreeService::toPokemon, (first, second) -> first));
		return new MyLettersView(letters.stream()
			.map(letter -> new MyLetterView(letter.getId(),
					pokemon.computeIfAbsent(letter.getDexNo(), this::pokemon), letter.getContent(),
					toBall(letter.getBall()), formatKst(letter.getCreatedAt())))
			.toList(), new PageInfo(page, PAGE_SIZE, letters.getTotalPages()));
	}

	/**
	 * 그 종의 기본 폼. 랜딩 인기 트리도 쓴다. 없으면 {@code 404 POKEMON_NOT_FOUND}. 대체 팩 표시(오너먼트로 바꾸기)는
	 * #74에서 개인 트리 응답과 함께 붙인다. 지금은 포켓몬 팩만 있다.
	 */
	PokemonView pokemon(int dexNo) {
		PackCharacter character = characterRepository
			.findFirstByPackAndDexNoAndForm(CharacterPack.POKEMON.id(), dexNo, BASE_FORM)
			.orElseThrow(() -> new ApiException(ErrorCode.POKEMON_NOT_FOUND));
		return toPokemon(character);
	}

	private static PokemonView toPokemon(PackCharacter character) {
		return new PokemonView(character.getDexNo(), character.getNameKo(), character.getImageUrl(),
				ShinySprite.urlOf(character.getImageUrl()));
	}

	/** 이번 3시간 구간의 내 한도 (TD-27, #174). 탈퇴 유예 중이면 로그인 세션이 없으므로 여기 오지 않는다. */
	private MyLetterStatus myStatus(Long userId, int dexNo, Instant now) {
		LetterWindow window = LetterWindow.containing(now);
		boolean nicknameRequired = userRepository.findById(userId).map(User::getNickname).isEmpty();
		return new MyLetterStatus(PublicLetter.WINDOW_LIMIT,
				letterRepository.countByAuthorIdAndCreatedAtGreaterThanEqual(userId, window.start()),
				letterRepository.existsByAuthorIdAndDexNoAndCreatedAtGreaterThanEqual(userId, dexNo, window.start()),
				formatKst(window.end()), letterRepository.existsByAuthorIdAndDexNoAndHiddenFalse(userId, dexNo),
				nicknameRequired);
	}

	private static LetterDecoration toDecoration(PublicLetter letter, Long viewerId) {
		return new LetterDecoration(letter.getId(), letter.getAuthor().getNickname(), toBall(letter.getBall()),
				isMine(letter, viewerId), isLocked(letter, viewerId), formatKst(letter.getCreatedAt()));
	}

	private static boolean isLocked(PublicLetter letter, Long viewerId) {
		return !isMine(letter, viewerId) && letter.getAuthor().arePokemonLettersPrivate();
	}

	private static boolean isMine(PublicLetter letter, Long viewerId) {
		return viewerId != null && viewerId.equals(letter.getAuthor().getId());
	}

	private static BallView toBall(Ball ball) {
		return new BallView(ball.getId(), ball.getNameKo(), ball.getImageUrl());
	}

	private static String formatKst(Instant time) {
		return time.atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

}
