package com.pokeletter.message;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.message.MessageDtos.BallView;
import com.pokeletter.message.MessageDtos.CharacterView;
import com.pokeletter.message.MessageDtos.CollectionItem;
import com.pokeletter.message.MessageDtos.CollectionView;
import com.pokeletter.message.MessageDtos.MessagePage;
import com.pokeletter.message.MessageDtos.MessageView;
import com.pokeletter.message.MessageDtos.PageInfo;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import java.time.Clock;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 트리 주인의 메시지 열어 보기와 삭제 (POL-RVL, POL-MSG-06).
 *
 * <p>확인 순서: 트리 있음({@code 404 TREE_NOT_FOUND}) → 트리 주인({@code 403 FORBIDDEN}) → 공개 시각 지남
 * ({@code 403 NOT_REVEALED}, 열어 보기만) → 메시지가 이 트리에 있음({@code 404 MESSAGE_NOT_FOUND}). 공개 여부는 서버
 * 시각으로만 판단한다 (POL-RVL-04).
 */
@Service
public class MessageBoxService {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	/** 도감 순서({@code sort_order}), 같은 포켓몬이면 일반 먼저. 묶음은 비어 있지 않다. */
	private static final Comparator<List<Message>> COLLECTION_ORDER = Comparator
		.comparing((List<Message> group) -> group.getFirst().getCharacter().getSortOrder())
		.thenComparing(group -> group.getFirst().isShiny());

	private final TreeRepository treeRepository;

	private final MessageRepository messageRepository;

	private final AppProperties appProperties;

	private final Clock clock;

	MessageBoxService(TreeRepository treeRepository, MessageRepository messageRepository, AppProperties appProperties,
			Clock clock) {
		this.treeRepository = treeRepository;
		this.messageRepository = messageRepository;
		this.appProperties = appProperties;
		this.clock = clock;
	}

	/** 내 트리의 메시지 목록. 최신순이고, 같은 시각이면 나중에 저장된 순이다. */
	@Transactional(readOnly = true)
	public MessagePage list(String publicTreeId, Long viewerId, int page, int size) {
		Tree tree = ownedTree(publicTreeId, viewerId);
		requireRevealed();
		Page<Message> messages = messageRepository.findByTreeIdOrderByCreatedAtDescIdDesc(tree.getId(),
				PageRequest.of(page, size));
		return new MessagePage(messages.stream().map(MessageBoxService::toView).toList(),
				new PageInfo(page, size, messages.getTotalPages()));
	}

	/** 내 트리의 메시지 하나. 개봉 연출에서 한 개씩 열 때 쓴다. */
	@Transactional(readOnly = true)
	public MessageView open(String publicTreeId, Long viewerId, long messageId) {
		Tree tree = ownedTree(publicTreeId, viewerId);
		requireRevealed();
		return toView(find(tree, messageId));
	}

	/**
	 * 받은 포켓몬 모아보기 (F-CHR-03). 같은 캐릭터·이로치 여부로 묶고 받은 횟수와 보낸 사람을 붙인다 (POL-CHR-05, 12).
	 * 친구 편지만 센다. 포켓몬 답장은 다른 표라 들어가지 않는다. 전체 도감·수집률·빈칸은 주지 않는다.
	 */
	@Transactional(readOnly = true)
	public CollectionView collection(String publicTreeId, Long viewerId) {
		Tree tree = ownedTree(publicTreeId, viewerId);
		requireRevealed();
		// 받은 순으로 읽으므로 묶음 안의 보낸 사람과 첫 시각도 받은 순이다
		Map<CollectionKey, List<Message>> groups = new LinkedHashMap<>();
		for (Message message : messageRepository.findAllByTreeIdOrderByCreatedAtAscIdAsc(tree.getId())) {
			groups.computeIfAbsent(new CollectionKey(message.getCharacter().getId(), message.isShiny()),
					key -> new ArrayList<>())
				.add(message);
		}
		List<CollectionItem> items = groups.values()
			.stream()
			.sorted(COLLECTION_ORDER)
			.map(MessageBoxService::toItem)
			.toList();
		return new CollectionView(items, items.size());
	}

	private record CollectionKey(int characterId, boolean shiny) {
	}

	private static CollectionItem toItem(List<Message> messages) {
		Message first = messages.getFirst();
		return new CollectionItem(toCharacterView(first.getCharacter(), first.isShiny()), first.isShiny(),
				messages.size(), messages.stream().map(Message::getNickname).toList(), formatKst(first));
	}

	/** 영구 삭제. 공개 전에도 할 수 있다 (POL-MSG-06). */
	@Transactional
	public void delete(String publicTreeId, Long viewerId, long messageId) {
		Tree tree = ownedTree(publicTreeId, viewerId);
		messageRepository.delete(find(tree, messageId));
	}

	private Tree ownedTree(String publicTreeId, Long viewerId) {
		Tree tree = treeRepository.findVisibleByPublicId(publicTreeId)
			.orElseThrow(() -> new ApiException(ErrorCode.TREE_NOT_FOUND));
		if (!tree.getOwner().getId().equals(viewerId)) {
			throw new ApiException(ErrorCode.FORBIDDEN);
		}
		return tree;
	}

	private void requireRevealed() {
		if (!appProperties.isRevealed(clock.instant())) {
			throw new ApiException(ErrorCode.NOT_REVEALED);
		}
	}

	private Message find(Tree tree, long messageId) {
		return messageRepository.findByIdAndTreeId(messageId, tree.getId())
			.orElseThrow(() -> new ApiException(ErrorCode.MESSAGE_NOT_FOUND));
	}

	private static MessageView toView(Message message) {
		return new MessageView(message.getId(), message.getNickname(), message.getContent(), message.isShiny(),
				toCharacterView(message.getCharacter(), message.isShiny()),
				new BallView(message.getBall().getId(), message.getBall().getNameKo(),
						message.getBall().getImageUrl()),
				formatKst(message));
	}

	private static CharacterView toCharacterView(PackCharacter character, boolean shiny) {
		String imageUrl = shiny ? ShinySprite.urlOf(character.getImageUrl()) : character.getImageUrl();
		return new CharacterView(character.getId(), character.getNameKo(), imageUrl);
	}

	private static String formatKst(Message message) {
		return message.getCreatedAt().atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
	}

}
