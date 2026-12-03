package com.pokeletter.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class UserTests {

	@Test
	void 닉네임은_한_번_정하면_바꿀_수_없다() {
		User user = new User(Provider.KAKAO, "1234");
		user.assignNickname("지우");

		assertThatThrownBy(() -> user.assignNickname("이슬")).isInstanceOf(IllegalStateException.class);
		assertThat(user.getNickname()).isEqualTo("지우");
	}

	@Test
	void 탈퇴를_다시_신청해도_처음_시각을_유지한다() {
		User user = new User(Provider.KAKAO, "1");
		Instant first = Instant.parse("2026-12-10T00:00:00Z");
		user.requestWithdrawal(first);
		user.requestWithdrawal(first.plusSeconds(3600));

		assertThat(user.getWithdrawnAt()).isEqualTo(first);
	}

	@Test
	void 탈퇴_신청_뒤_정확히_7일부터_만료다() {
		User user = new User(Provider.KAKAO, "1");
		Instant requested = Instant.parse("2026-12-10T00:00:00Z");
		user.requestWithdrawal(requested);

		assertThat(user.withdrawalExpired(requested.plus(User.WITHDRAWAL_GRACE).minusNanos(1000))).isFalse();
		assertThat(user.withdrawalExpired(requested.plus(User.WITHDRAWAL_GRACE))).isTrue();
	}

}
