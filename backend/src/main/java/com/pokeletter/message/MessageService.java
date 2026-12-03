package com.pokeletter.message;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.filter.ProfanityFilter;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.global.input.InputText;
import com.pokeletter.global.ratelimit.RateLimiter;
import com.pokeletter.message.MessageDtos.BallView;
import com.pokeletter.message.MessageDtos.CharacterView;
import com.pokeletter.message.MessageDtos.CreateMessageRequest;
import com.pokeletter.message.MessageDtos.CreateMessageResponse;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 익명 메시지 보내기 ({@code POST /api/v1/trees/{treeId}/messages}). 처리 순서는 명세를 따른다 (#81, #16).
 *
 * <ol>
 * <li>IP 횟수 제한. 이후 단계에서 거절된 요청도 센다 (POL-ABU-01, POL-FLT-07)
 * <li>입력 검증, 트리·캐릭터·볼 확인, 욕설 필터 (잠그기 전)
 * <li>트리 행 잠금
 * <li>같은 요청 번호로 저장된 편지가 있으면 그 편지 ({@code 200})
 * <li>편지가 200개면 {@code 409 TREE_FULL}
 * <li>저장 ({@code 201})
 * </ol>
 */
@Service
public class MessageService {

	static final int MAX_NICKNAME_LENGTH = 10;

	static final int MAX_CONTENT_LENGTH = 500;

	private static final String INAPPROPRIATE = "부적절한 표현이 있어요.";

	private final TreeRepository treeRepository;

	private final MessageRepository messageRepository;

	private final PackCharacterRepository characterRepository;

	private final BallRepository ballRepository;

	private final ProfanityFilter profanityFilter;

	private final RateLimiter rateLimiter;

	private final AppProperties appProperties;

	private final TransactionTemplate transactionTemplate;

	MessageService(TreeRepository treeRepository, MessageRepository messageRepository,
			PackCharacterRepository characterRepository, BallRepository ballRepository,
			ProfanityFilter profanityFilter, @Qualifier("messageRateLimiter") RateLimiter rateLimiter,
			AppProperties appProperties, TransactionTemplate transactionTemplate) {
		this.treeRepository = treeRepository;
		this.messageRepository = messageRepository;
		this.characterRepository = characterRepository;
		this.ballRepository = ballRepository;
		this.profanityFilter = profanityFilter;
		this.rateLimiter = rateLimiter;
		this.appProperties = appProperties;
		this.transactionTemplate = transactionTemplate;
	}

	/** 보낸 결과. {@code created}가 {@code false}면 같은 요청 번호로 이미 저장된 편지다. */
	public record Result(CreateMessageResponse message, boolean created) {
	}

	public Result create(String publicTreeId, CreateMessageRequest request, String clientIp) {
		rateLimiter.consume(clientIp);

		String requestId = validateRequestId(request.requestId());
		String nickname = InputText.require("nickname", request.nickname(), 1, MAX_NICKNAME_LENGTH);
		String content = InputText.require("content", request.content(), 1, MAX_CONTENT_LENGTH);
		Integer characterId = required("characterId", request.characterId());
		Integer ballId = required("ballId", request.ballId());

		Tree tree = treeRepository.findVisibleByPublicId(publicTreeId)
			.orElseThrow(() -> new ApiException(ErrorCode.TREE_NOT_FOUND));
		PackCharacter character = characterRepository
			.findByIdAndPackAndActiveTrue(characterId, appProperties.characterPack().id())
			.orElseThrow(() -> new ApiException(ErrorCode.CHARACTER_NOT_FOUND));
		Ball ball = ballRepository.findByIdAndActiveTrue(ballId)
			.orElseThrow(() -> new ApiException(ErrorCode.BALL_NOT_FOUND));

		if (Boolean.FALSE.equals(request.allowMasking())) {
			rejectIfInappropriate(nickname, content);
		}
		String maskedNickname = profanityFilter.mask(nickname);
		String maskedContent = profanityFilter.mask(content);
		boolean shiny = Boolean.TRUE.equals(request.shiny());

		return transactionTemplate.execute(status -> {
			Tree locked = treeRepository.findByIdForUpdate(tree.getId())
				.orElseThrow(() -> new ApiException(ErrorCode.TREE_NOT_FOUND));
			var existing = messageRepository.findByTreeIdAndRequestId(locked.getId(), requestId);
			if (existing.isPresent()) {
				return new Result(toResponse(existing.get()), false);
			}
			if (messageRepository.countByTreeId(locked.getId()) >= Tree.MAX_MESSAGES) {
				throw new ApiException(ErrorCode.TREE_FULL);
			}
			Message saved = messageRepository.save(
					new Message(locked, requestId, maskedNickname, maskedContent, character, shiny, ball));
			return new Result(toResponse(saved), true);
		});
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

	/** UUID 문자열(36자)만 받는다. 대소문자는 그대로 저장한다. */
	private static String validateRequestId(String requestId) {
		if (requestId == null || requestId.length() != 36) {
			throw invalid("requestId", "UUID 형식이어야 해요.");
		}
		try {
			UUID.fromString(requestId);
		}
		catch (IllegalArgumentException exception) {
			throw invalid("requestId", "UUID 형식이어야 해요.");
		}
		return requestId;
	}

	private static Integer required(String field, Integer value) {
		if (value == null) {
			throw invalid(field, "필수 항목이에요.");
		}
		return value;
	}

	private static ApiException invalid(String field, String reason) {
		return new ApiException(ErrorCode.INVALID_INPUT, Map.of(field, reason));
	}

	private static CreateMessageResponse toResponse(Message message) {
		Ball ball = message.getBall();
		PackCharacter character = message.getCharacter();
		String imageUrl = message.isShiny() ? ShinySprite.urlOf(character.getImageUrl()) : character.getImageUrl();
		return new CreateMessageResponse(message.getId(), message.getNickname(),
				new BallView(ball.getId(), ball.getNameKo(), ball.getImageUrl()), message.isShiny(),
				new CharacterView(character.getId(), character.getNameKo(), imageUrl));
	}

}
