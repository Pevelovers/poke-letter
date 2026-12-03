package com.pokeletter.publicletter;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.ball.Ball;
import com.pokeletter.character.CharacterPack;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.publicletter.PokemonTreeDtos.BallView;
import com.pokeletter.publicletter.PokemonTreeDtos.LetterDecoration;
import com.pokeletter.publicletter.PokemonTreeDtos.LetterView;
import com.pokeletter.publicletter.PokemonTreeDtos.MyLetterStatus;
import com.pokeletter.publicletter.PokemonTreeDtos.PageInfo;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeItem;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeList;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonTreeView;
import com.pokeletter.publicletter.PokemonTreeDtos.PokemonView;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 포켓몬 공용 트리 목록·보기·편지 열기 (명세 6장). 트리는 따로 저장하지 않고, 보이는 편지가 1통 이상인 기본 종이 곧
 * 트리다 (POL-PUB-01, 02).
 */
@Service
class PokemonTreeService {

	/** 장식 페이지당 개수. 개인 트리와 같다. */
	static final int PAGE_SIZE = 10;

	private static final String BASE_FORM = "base";

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final PublicLetterRepository letterRepository;

	private final PackCharacterRepository characterRepository;

	private final UserRepository userRepository;

	private final AppProperties appProperties;

	private final Clock clock;

	PokemonTreeService(PublicLetterRepository letterRepository, PackCharacterRepository characterRepository,
			UserRepository userRepository, AppProperties appProperties, Clock clock) {
		this.letterRepository = letterRepository;
		this.characterRepository = characterRepository;
		this.userRepository = userRepository;
		this.appProperties = appProperties;
		this.clock = clock;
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
				letters.stream()
					.map(letter -> new LetterDecoration(letter.getId(), letter.getAuthor().getNickname(),
							toBall(letter.getBall()), isMine(letter, viewerId), formatKst(letter.getCreatedAt())))
					.toList(),
				viewerId == null ? null : myStatus(viewerId, dexNo, now),
				new PageInfo(page, PAGE_SIZE, letters.getTotalPages()));
	}

	/** 편지 열기. 공개 전 {@code 403 NOT_REVEALED} → 보이는 편지가 이 트리에 있음 {@code 404 LETTER_NOT_FOUND}. */
	@Transactional(readOnly = true)
	LetterView open(int dexNo, long letterId, Long viewerId) {
		if (!appProperties.isRevealed(clock.instant())) {
			throw new ApiException(ErrorCode.NOT_REVEALED);
		}
		PublicLetter letter = letterRepository.findVisible(letterId, dexNo)
			.orElseThrow(() -> new ApiException(ErrorCode.LETTER_NOT_FOUND));
		return new LetterView(letter.getId(), letter.getAuthor().getNickname(), letter.getContent(),
				toBall(letter.getBall()), isMine(letter, viewerId), formatKst(letter.getCreatedAt()));
	}

	/**
	 * 그 종의 기본 폼. 대체 팩 표시(오너먼트로 바꾸기)는 #74에서 개인 트리 응답과 함께 붙인다. 지금은 포켓몬 팩만 있다.
	 */
	private PokemonView pokemon(int dexNo) {
		PackCharacter character = characterRepository
			.findFirstByPackAndDexNoAndForm(CharacterPack.POKEMON.id(), dexNo, BASE_FORM)
			.orElseThrow(() -> new ApiException(ErrorCode.POKEMON_NOT_FOUND));
		return new PokemonView(character.getDexNo(), character.getNameKo(), character.getImageUrl(),
				ShinySprite.urlOf(character.getImageUrl()));
	}

	/** 오늘 = KST 자정부터 (TD-27). 탈퇴 유예 중이면 로그인 세션이 없으므로 여기 오지 않는다. */
	private MyLetterStatus myStatus(Long userId, int dexNo, Instant now) {
		Instant todayStart = LocalDate.ofInstant(now, KST).atStartOfDay(KST).toInstant();
		boolean nicknameRequired = userRepository.findById(userId).map(User::getNickname).isEmpty();
		return new MyLetterStatus(PublicLetter.DAILY_LIMIT,
				letterRepository.countByAuthorIdAndCreatedAtGreaterThanEqual(userId, todayStart),
				letterRepository.existsByAuthorIdAndDexNoAndCreatedAtGreaterThanEqual(userId, dexNo, todayStart),
				letterRepository.existsByAuthorIdAndDexNoAndHiddenFalse(userId, dexNo), nicknameRequired);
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
