package com.pokeletter.auth;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import com.pokeletter.user.WithdrawalCancelNotice;
import java.time.Clock;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 처음 로그인하면 계정을 만들고, 이미 있으면 그 계정을 쓴다. 제공자가 다르면 다른 계정이다 (POL-ACC-04).
 *
 * <p>탈퇴 유예 중인 계정 (POL-PRV-03, TD-10):
 * <ul>
 * <li>7일 안에 로그인하면 탈퇴 신청을 취소하고, 다음 {@code GET /me}에서 한 번 알린다
 * <li>7일이 지났는데 삭제 작업이 아직 돌지 않았으면 지금 지우고 새 계정을 만든다
 * </ul>
 *
 * <p>읽기 전용 시각({@code lettersCloseAt}) 이후에는 새 계정을 만들지 않고 {@link SignupClosedException}을 던진다. 이미
 * 있는 계정의 로그인과 탈퇴 취소는 그대로 된다. 7일이 지난 탈퇴 계정은 지우기만 한다 (POL-END-04, #150).
 */
@Service
public class LoginUserRegistrar {

	private final UserRepository userRepository;

	private final AppProperties appProperties;

	private final Clock clock;

	private final TransactionTemplate transactionTemplate;

	LoginUserRegistrar(UserRepository userRepository, AppProperties appProperties, Clock clock,
			TransactionTemplate transactionTemplate) {
		this.userRepository = userRepository;
		this.appProperties = appProperties;
		this.clock = clock;
		this.transactionTemplate = transactionTemplate;
	}

	public User findOrCreate(Provider provider, String providerUserId) {
		Optional<User> found = userRepository.findByProviderAndProviderUserId(provider, providerUserId);
		if (found.isEmpty()) {
			return create(provider, providerUserId);
		}
		User user = found.get();
		if (!user.isWithdrawing()) {
			return user;
		}
		if (user.withdrawalExpired(clock.instant())) {
			transactionTemplate.executeWithoutResult(status -> userRepository.deleteWithCascade(user.getId()));
			return create(provider, providerUserId);
		}
		user.cancelWithdrawal();
		User restored = userRepository.saveAndFlush(user);
		WithdrawalCancelNotice.remember();
		return restored;
	}

	private User create(Provider provider, String providerUserId) {
		if (!appProperties.isAcceptingLetters(clock.instant())) {
			throw new SignupClosedException();
		}
		try {
			return userRepository.saveAndFlush(new User(provider, providerUserId));
		}
		catch (DataIntegrityViolationException ex) {
			// 같은 계정으로 동시에 처음 로그인한 경우: 먼저 만들어진 계정을 쓴다
			return userRepository.findByProviderAndProviderUserId(provider, providerUserId).orElseThrow(() -> ex);
		}
	}

}
