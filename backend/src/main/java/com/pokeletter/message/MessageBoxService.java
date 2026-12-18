package com.pokeletter.message;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.character.PackCharacter;
import com.pokeletter.character.ShinySprite;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.message.MessageDtos.BallView;
import com.pokeletter.message.MessageDtos.CharacterView;
import com.pokeletter.message.MessageDtos.MessagePage;
import com.pokeletter.message.MessageDtos.MessageView;
import com.pokeletter.message.MessageDtos.PageInfo;
import com.pokeletter.tree.Tree;
import com.pokeletter.tree.TreeRepository;
import java.time.Clock;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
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
		PackCharacter character = message.getCharacter();
		String imageUrl = message.isShiny() ? ShinySprite.urlOf(character.getImageUrl()) : character.getImageUrl();
		return new MessageView(message.getId(), message.getNickname(), message.getContent(), message.isShiny(),
				new CharacterView(character.getId(), character.getNameKo(), imageUrl),
				new BallView(message.getBall().getId(), message.getBall().getNameKo(),
						message.getBall().getImageUrl()),
				message.getCreatedAt().atZone(KST).toOffsetDateTime().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
	}

}
