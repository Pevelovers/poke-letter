package com.pokeletter.user;

import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 탈퇴 신청 뒤 7일이 지난 계정을 하루 한 번 지운다 (POL-PRV-03, TD-10). 계정 행만 지우고 나머지는 DB의 ON DELETE
 * CASCADE가 지운다 (#91). 사용자가 적은 시각 그대로 지우도록 새벽 4시(KST)에 돈다.
 */
@Component
public class WithdrawalPurgeJob {

	private static final Logger log = LoggerFactory.getLogger(WithdrawalPurgeJob.class);

	private final UserRepository userRepository;

	private final Clock clock;

	WithdrawalPurgeJob(UserRepository userRepository, Clock clock) {
		this.userRepository = userRepository;
		this.clock = clock;
	}

	@Scheduled(cron = "${app.withdrawal.purge-cron:0 0 4 * * *}", zone = "Asia/Seoul")
	@Transactional
	public int purge() {
		int deleted = userRepository.deleteWithdrawnBefore(clock.instant().minus(User.WITHDRAWAL_GRACE));
		// 개인정보가 없도록 개수만 남긴다 (POL-PRV-05)
		log.info("탈퇴 유예가 끝난 계정 {}개를 지웠다", deleted);
		return deleted;
	}

}
