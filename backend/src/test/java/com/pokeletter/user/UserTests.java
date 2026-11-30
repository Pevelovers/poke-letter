package com.pokeletter.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class UserTests {

	@Test
	void 닉네임은_한_번_정하면_바꿀_수_없다() {
		User user = new User(Provider.KAKAO, "1234");
		user.assignNickname("지우");

		assertThatThrownBy(() -> user.assignNickname("이슬")).isInstanceOf(IllegalStateException.class);
		assertThat(user.getNickname()).isEqualTo("지우");
	}

}
