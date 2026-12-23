package com.pokeletter.tree;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.ball.BallListService;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.filter.ImpersonationFilter;
import com.pokeletter.filter.ProfanityFilter;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.global.input.InputText;
import com.pokeletter.message.Message;
import com.pokeletter.message.MessageRepository;
import com.pokeletter.publicletter.ReplyService;
import com.pokeletter.tree.TreeDtos.Decoration;
import com.pokeletter.tree.TreeDtos.DecorationBall;
import com.pokeletter.tree.TreeDtos.PageInfo;
import com.pokeletter.tree.TreeDtos.PrivateDecoration;
import com.pokeletter.tree.TreeDtos.PrivateTreeResponse;
import com.pokeletter.tree.TreeDtos.TreeCharacter;
import com.pokeletter.tree.TreeDtos.TreeResponse;
import com.pokeletter.tree.TreeDtos.TreeView;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.IntStream;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/** 트리 만들기와 보기. 트리 주인 확인과 공개 여부 판단은 여기서 한다. */
@Service
class TreeService {

	/** 장식 페이지당 개수 (POL-TRE-04, A-04). */
	static final int PAGE_SIZE = 10;

	static final int MAX_NICKNAME_LENGTH = 10;

	private static final String OWNER_CONSTRAINT = "uk_trees_owner_id";

	private static final String PUBLIC_ID_CONSTRAINT = "uk_trees_public_id";

	/** 공유 ID가 겹칠 때 새 ID로 다시 시도하는 횟수. 62^10가지라 사실상 한 번에 끝난다. */
	private static final int MAX_ATTEMPTS = 3;

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private final TreeRepository treeRepository;

	private final UserRepository userRepository;

	private final MessageRepository messageRepository;

	private final BallListService ballListService;

	private final ReplyService replyService;

	private final TreeIdGenerator idGenerator;

	private final ProfanityFilter profanityFilter;

	private final ImpersonationFilter impersonationFilter;

	private final AppProperties appProperties;

	private final Clock clock;

	private final TransactionTemplate transactionTemplate;

	TreeService(TreeRepository treeRepository, UserRepository userRepository, MessageRepository messageRepository,
			ReplyService replyService, TreeIdGenerator idGenerator, ProfanityFilter profanityFilter, ImpersonationFilter impersonationFilter,
			AppProperties appProperties, Clock clock,
			TransactionTemplate transactionTemplate, BallListService ballListService) {
		this.ballListService = ballListService;
		this.treeRepository = treeRepository;
		this.userRepository = userRepository;
		this.messageRepository = messageRepository;
		this.replyService = replyService;
		this.idGenerator = idGenerator;
		this.profanityFilter = profanityFilter;
		this.impersonationFilter = impersonationFilter;
		this.appProperties = appProperties;
		this.clock = clock;
		this.transactionTemplate = transactionTemplate;
	}

	/**
	 * 닉네임을 정하고 트리를 만든다. 계정당 1개 (POL-TRE-01).
	 *
	 * <p>"이미 있는지 확인 → 저장"만으로는 동시 요청 두 개가 모두 통과할 수 있으므로 최종 보장은 DB 제약
	 * {@code uk_trees_owner_id}에 맡기고, 위반을 {@code 409 TREE_ALREADY_EXISTS}로 바꾼다. 공유 ID 충돌
	 * ({@code uk_trees_public_id})은 새 ID로 다시 시도한다. 실패한 시도는 롤백되므로 시도마다 트랜잭션을 새로 연다.
	 *
	 * <p>읽기 전용 시각 이후에는 닉네임을 검사하기 전에 {@code 403 TREE_CREATION_CLOSED}로 거절한다 (POL-END-04, #150).
	 */
	Tree create(Long userId, String rawNickname) {
		if (!appProperties.isAcceptingLetters(clock.instant())) {
			throw new ApiException(ErrorCode.TREE_CREATION_CLOSED);
		}
		String nickname = validateNickname(rawNickname);
		for (int attempt = 1;; attempt++) {
			try {
				return transactionTemplate.execute(status -> createOnce(userId, nickname));
			}
			catch (DataIntegrityViolationException exception) {
				if (violates(exception, OWNER_CONSTRAINT)) {
					throw new ApiException(ErrorCode.TREE_ALREADY_EXISTS);
				}
				if (!violates(exception, PUBLIC_ID_CONSTRAINT) || attempt >= MAX_ATTEMPTS) {
					throw exception;
				}
			}
		}
	}

	private Tree createOnce(Long userId, String nickname) {
		User user = userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
		if (treeRepository.existsByOwnerId(userId)) {
			throw new ApiException(ErrorCode.TREE_ALREADY_EXISTS);
		}
		String publicId = idGenerator.next();
		user.assignNickname(nickname);
		// 계정 행을 먼저 갱신해 잠근다. 트리를 먼저 넣으면 동시 요청끼리 외래 키 공유 잠금을 쥐고 교착될 수 있다
		userRepository.flush();
		return treeRepository.saveAndFlush(new Tree(publicId, user));
	}

	/**
	 * 앞뒤 공백을 지운 뒤 1~10자(코드 포인트). 욕설·음담패설과 운영자 사칭 단어는 마스킹하지 않고 거절한다 (POL-TRE-02,
	 * POL-FLT-06, TD-15).
	 */
	private String validateNickname(String rawNickname) {
		String nickname = InputText.require("nickname", rawNickname, 1, MAX_NICKNAME_LENGTH);
		if (profanityFilter.contains(nickname) || impersonationFilter.contains(nickname)) {
			// 어떤 단어가 걸렸는지는 응답에 넣지 않는다
			throw new ApiException(ErrorCode.INAPPROPRIATE_NICKNAME);
		}
		return nickname;
	}

	private static boolean violates(DataIntegrityViolationException exception, String constraint) {
		String message = exception.getMostSpecificCause().getMessage();
		return message != null && message.contains(constraint);
	}

	@Transactional
	void updateSettings(String publicId, Long userId, boolean hidden) {
		Tree tree = treeRepository.findVisibleByPublicId(publicId)
			.orElseThrow(() -> new ApiException(ErrorCode.TREE_NOT_FOUND));
		if (!tree.getOwner().getId().equals(userId)) {
			throw new ApiException(ErrorCode.FORBIDDEN);
		}
		tree.setHideMessageCount(hidden);
	}

	private List<PrivateDecoration> randomDecorations() {
		var balls = ballListService.balls().balls();
		if (balls.isEmpty()) {
			throw new ApiException(ErrorCode.INTERNAL_ERROR);
		}
		return IntStream.range(0, PAGE_SIZE).mapToObj(index -> {
			var ball = balls.get(ThreadLocalRandom.current().nextInt(balls.size()));
			return new PrivateDecoration(new DecorationBall(ball.ballId(), ball.name(), ball.imageUrl()));
		}).toList();
	}

	/**
	 * 트리 보기. 누구나 부를 수 있다 (POL-TRE-05).
	 *
	 * @param viewerId 로그인한 사용자. 로그인하지 않았으면 {@code null}
	 */
	@Transactional(readOnly = true)
	TreeView view(String publicId, Long viewerId, int page) {
		Tree tree = treeRepository.findVisibleByPublicId(publicId)
			.orElseThrow(() -> new ApiException(ErrorCode.TREE_NOT_FOUND));
		boolean isOwner = viewerId != null && viewerId.equals(tree.getOwner().getId());
		Instant now = clock.instant();
		boolean revealed = appProperties.isRevealed(now);
		boolean acceptingLetters = appProperties.isAcceptingLetters(now);
		if (tree.isHideMessageCount() && !isOwner) {
			boolean full = messageRepository.countByTreeId(tree.getId()) >= Tree.MAX_MESSAGES;
			return new PrivateTreeResponse(publicId, tree.getOwner().getNickname(), false, revealed, acceptingLetters,
					true, full,
					randomDecorations(), replyService.companions(tree.getOwner().getId()));
		}
		Page<Message> messages = messageRepository.findByTreeIdOrderByCreatedAtDescIdDesc(tree.getId(),
				PageRequest.of(page, PAGE_SIZE));
		long messageCount = messages.getTotalElements();
		List<Decoration> decorations = messages.stream().map(message -> toDecoration(message, revealed)).toList();
		// 답장은 트리 주인에게만 준다. 방문자면 null이라 필드째 빠진다 (POL-PUB-08)
		var replies = isOwner ? replyService.decorations(tree.getOwner().getId()) : null;
		return new TreeResponse(tree.getPublicId(), tree.getOwner().getNickname(), isOwner, revealed,
				acceptingLetters, tree.isHideMessageCount(), messageCount, messageCount >= Tree.MAX_MESSAGES, decorations,
				replyService.companions(tree.getOwner().getId()),
				replies,
				new PageInfo(page, PAGE_SIZE, messages.getTotalPages()));
	}

	/** 공유 링크 미리보기용 트리 주인 닉네임. 없는 트리면 비어 있다. */
	@Transactional(readOnly = true)
	Optional<String> ownerNickname(String publicId) {
		return treeRepository.findVisibleByPublicId(publicId).map(tree -> tree.getOwner().getNickname());
	}

	/** 공개 전에는 포켓몬을 넣지 않는다 (POL-RVL-01). 볼과 이로치 여부는 공개 전에도 준다 (POL-CHR-10, 12). */
	private static Decoration toDecoration(Message message, boolean revealed) {
		boolean shiny = message.isShiny();
		TreeCharacter character = revealed ? toCharacter(message.getCharacter(), shiny) : null;
		return new Decoration(message.getId(), message.getNickname(),
				new DecorationBall(message.getBall().getId(), message.getBall().getNameKo(),
						message.getBall().getImageUrl()),
				shiny, character, formatKst(message.getCreatedAt()));
	}

	private static TreeCharacter toCharacter(PackCharacter character, boolean shiny) {
		String imageUrl = shiny ? ShinySprite.urlOf(character.getImageUrl()) : character.getImageUrl();
		return new TreeCharacter(character.getId(), character.getNameKo(), imageUrl);
	}

	private static String formatKst(Instant time) {
		return time.atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

}
