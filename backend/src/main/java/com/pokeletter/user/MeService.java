package com.pokeletter.user;

import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.message.MessageRepository;
import com.pokeletter.tree.TreeRepository;
import java.time.Clock;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class MeService {

	private final UserRepository userRepository;

	private final TreeRepository treeRepository;

	private final MessageRepository messageRepository;

	private final Clock clock;

	MeService(UserRepository userRepository, TreeRepository treeRepository, MessageRepository messageRepository,
			Clock clock) {
		this.userRepository = userRepository;
		this.treeRepository = treeRepository;
		this.messageRepository = messageRepository;
		this.clock = clock;
	}

	/**
	 * 세션은 있지만 계정이 지워졌거나 탈퇴 유예 중이면(다른 기기의 세션) 비어 있다.
	 *
	 * @param withdrawalCancelled 이번 로그인에서 탈퇴 신청을 취소했으면 {@code true}
	 */
	@Transactional(readOnly = true)
	Optional<MeResponse> me(Long userId, boolean withdrawalCancelled) {
		return userRepository.findById(userId).filter(user -> !user.isWithdrawing()).map(user -> new MeResponse(
				user.getProvider().name().toLowerCase(Locale.ROOT), user.getNickname(),
				treeRepository.findByOwnerId(userId)
					.map(tree -> new MeResponse.TreeSummary(tree.getPublicId(), user.getNickname(),
							messageRepository.countByTreeId(tree.getId())))
					.orElse(null),
				withdrawalCancelled, user.arePokemonLettersPrivate(), user.hasChosenPokemonLetterPrivacy()));
	}

	/** 탈퇴 신청과 같은 행을 잠근 뒤 계정 상태를 확인한다. 편지 접수 마감 후에도 변경할 수 있다. */
	@Transactional
	void updateSettings(Long userId, boolean pokemonLettersPrivate) {
		User user = userRepository.findByIdForUpdate(userId)
			.filter(account -> !account.isWithdrawing())
			.orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
		user.setPokemonLettersPrivate(pokemonLettersPrivate);
	}

	/**
	 * 탈퇴를 신청한다. 바로 지우지 않고 7일 동안 없는 사람처럼 숨긴다. 7일이 지나면 {@link WithdrawalPurgeJob}이
	 * 지운다 (POL-PRV-03, TD-10).
	 */
	@Transactional
	void withdraw(Long userId) {
		userRepository.findByIdForUpdate(userId).ifPresent(user -> user.requestWithdrawal(clock.instant()));
	}

}
