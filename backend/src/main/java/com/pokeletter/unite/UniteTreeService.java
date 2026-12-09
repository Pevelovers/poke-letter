package com.pokeletter.unite;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.character.CharacterPack;
import com.pokeletter.filter.ImpersonationFilter;
import com.pokeletter.filter.ProfanityFilter;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.global.input.InputText;
import com.pokeletter.global.ratelimit.RateLimiter;
import com.pokeletter.unite.UniteDtos.PageInfo;
import com.pokeletter.unite.UniteDtos.UniteCharacterList;
import com.pokeletter.unite.UniteDtos.UniteCharacterView;
import com.pokeletter.unite.UniteDtos.UniteDecoration;
import com.pokeletter.unite.UniteDtos.UniteLetterView;
import com.pokeletter.unite.UniteDtos.UniteTreeView;
import com.pokeletter.unite.UniteDtos.WriteUniteLetterRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 유나이트 작별 트리 (명세 7장). 트리는 하나이고 따로 저장하지 않는다 (TD-23). 로그인 없이 쓰고(POL-UNI-01), 공개 규칙은
 * 공용 트리와 같으며, 접수는 {@code uniteCloseAt}에 닫는다 (POL-UNI-04).
 */
@Service
class UniteTreeService {

	static final int MAX_NICKNAME_LENGTH = 10;

	static final int MAX_CONTENT_LENGTH = 500;

	private static final String INAPPROPRIATE = "부적절한 표현이 있어요.";

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final UniteLetterRepository letterRepository;

	private final UniteCharacterRepository characterRepository;

	private final ProfanityFilter profanityFilter;

	private final ImpersonationFilter impersonationFilter;

	private final RateLimiter rateLimiter;

	private final AppProperties appProperties;

	private final Clock clock;

	private final TransactionTemplate transactionTemplate;

	UniteTreeService(UniteLetterRepository letterRepository, UniteCharacterRepository characterRepository,
			ProfanityFilter profanityFilter, ImpersonationFilter impersonationFilter,
			@Qualifier("uniteLetterRateLimiter") RateLimiter rateLimiter, AppProperties appProperties, Clock clock,
			TransactionTemplate transactionTemplate) {
		this.letterRepository = letterRepository;
		this.characterRepository = characterRepository;
		this.profanityFilter = profanityFilter;
		this.impersonationFilter = impersonationFilter;
		this.rateLimiter = rateLimiter;
		this.appProperties = appProperties;
		this.clock = clock;
		this.transactionTemplate = transactionTemplate;
	}

	/** 쓴 결과. {@code created}가 {@code false}면 같은 요청 번호로 이미 저장된 편지다. */
	record WriteResult(UniteDecoration letter, boolean created) {
	}

	/**
	 * 선택 화면의 유나이트 포켓몬 목록. 대체 팩(오너먼트)은 아직 없어(#74) 개인 트리 캐릭터 목록처럼 빈 목록을 준다.
	 */
	@Transactional(readOnly = true)
	UniteCharacterList characters() {
		if (appProperties.characterPack() != CharacterPack.POKEMON) {
			return new UniteCharacterList(List.of());
		}
		return new UniteCharacterList(characterRepository.findAllByActiveTrueOrderBySortOrder()
			.stream()
			.map(UniteCharacterView::from)
			.toList());
	}

	/** 트리 보기. 숨긴 편지는 장식과 편지 수에 넣지 않는다. 우표는 공개 전에도 보인다 (TD-22). */
	@Transactional(readOnly = true)
	UniteTreeView view(int page, int size) {
		Instant now = clock.instant();
		Page<UniteLetter> letters = letterRepository.findVisible(PageRequest.of(page, size));
		return new UniteTreeView(appProperties.isRevealed(now), appProperties.isAcceptingUniteLetters(now),
				format(appProperties.uniteCloseAt()), letters.getTotalElements(),
				letters.stream().map(UniteTreeService::toDecoration).toList(),
				new PageInfo(page, size, letters.getTotalPages()));
	}

	/** 편지 열기. 공개 전 {@code 403 NOT_REVEALED} → 숨긴 편지나 없는 편지 {@code 404 LETTER_NOT_FOUND}. */
	@Transactional(readOnly = true)
	UniteLetterView open(long letterId) {
		if (!appProperties.isRevealed(clock.instant())) {
			throw new ApiException(ErrorCode.NOT_REVEALED);
		}
		UniteLetter letter = letterRepository.findVisible(letterId)
			.orElseThrow(() -> new ApiException(ErrorCode.LETTER_NOT_FOUND));
		return new UniteLetterView(letter.getId(), letter.getNickname(), letter.getContent(),
				UniteCharacterView.from(letter.getUniteCharacter()), format(letter.getCreatedAt()));
	}

	/**
	 * 작별 편지 쓰기 (명세 7장). 처리 순서:
	 * <ol>
	 * <li>IP 횟수 제한. 이후 단계에서 거절된 요청도 센다 (TD-29, POL-FLT-07)
	 * <li>입력 검증 (요청 번호 형식, 닉네임 1~10자, 내용 1~500자, 포켓몬 필수)
	 * <li>같은 요청 번호로 저장된 편지가 있으면 그 편지 ({@code 200}). 마감 뒤의 재전송도 처음 결과를 받는다
	 * <li>접수 마감이면 {@code 403 LETTERS_CLOSED}
	 * <li>활성 유나이트 포켓몬이 아니면 {@code 404 UNITE_CHARACTER_NOT_FOUND}
	 * <li>닉네임에 운영자 사칭 단어가 있으면 {@code 400 INAPPROPRIATE_NICKNAME} (TD-30). 욕설은
	 * {@code allowMasking=false}일 때만 {@code 422}, 아니면 가린다
	 * <li>저장 ({@code 201}). 같은 요청 번호가 동시에 오면 한쪽이 유일 키에 걸리므로 먼저 저장된 편지를 준다
	 * </ol>
	 */
	WriteResult write(WriteUniteLetterRequest request, String clientIp) {
		rateLimiter.consume(clientIp);

		String requestId = InputText.requireRequestId(request.requestId());
		String nickname = InputText.require("nickname", request.nickname(), 1, MAX_NICKNAME_LENGTH);
		String content = InputText.require("content", request.content(), 1, MAX_CONTENT_LENGTH);
		Integer characterId = InputText.requireValue("uniteCharacterId", request.uniteCharacterId());

		var existing = letterRepository.findByRequestId(requestId);
		if (existing.isPresent()) {
			return new WriteResult(toDecoration(existing.get()), false);
		}
		if (!appProperties.isAcceptingUniteLetters(clock.instant())) {
			throw new ApiException(ErrorCode.LETTERS_CLOSED);
		}
		UniteCharacter character = characterRepository.findByIdAndActiveTrue(characterId)
			.orElseThrow(() -> new ApiException(ErrorCode.UNITE_CHARACTER_NOT_FOUND));
		if (impersonationFilter.contains(nickname)) {
			// 어떤 단어가 걸렸는지는 응답에 넣지 않는다
			throw new ApiException(ErrorCode.INAPPROPRIATE_NICKNAME);
		}
		if (Boolean.FALSE.equals(request.allowMasking())) {
			rejectIfInappropriate(nickname, content);
		}
		UniteLetter letter = new UniteLetter(requestId, profanityFilter.mask(nickname), profanityFilter.mask(content),
				character);
		try {
			UniteLetter saved = transactionTemplate.execute(status -> letterRepository.saveAndFlush(letter));
			return new WriteResult(toDecoration(saved), true);
		}
		catch (DataIntegrityViolationException exception) {
			return letterRepository.findByRequestId(requestId)
				.map(found -> new WriteResult(toDecoration(found), false))
				.orElseThrow(() -> exception);
		}
	}

	/** 걸린 칸 이름과 사유만 알려 준다. 감지된 단어는 넣지 않는다 (POL-FLT-07). */
	private void rejectIfInappropriate(String nickname, String content) {
		Map<String, String> fields = new LinkedHashMap<>();
		if (profanityFilter.contains(nickname)) {
			fields.put("nickname", INAPPROPRIATE);
		}
		if (profanityFilter.contains(content)) {
			fields.put("content", INAPPROPRIATE);
		}
		if (!fields.isEmpty()) {
			throw new ApiException(ErrorCode.INAPPROPRIATE_CONTENT, fields);
		}
	}

	private static UniteDecoration toDecoration(UniteLetter letter) {
		return new UniteDecoration(letter.getId(), letter.getNickname(),
				UniteCharacterView.from(letter.getUniteCharacter()), format(letter.getCreatedAt()));
	}

	private static String format(Instant time) {
		return time.atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

	private static String format(OffsetDateTime time) {
		return time.atZoneSameInstant(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

}
