package com.pokeletter.report;

import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.publicletter.PublicLetter;
import com.pokeletter.publicletter.PublicLetterReport;
import com.pokeletter.publicletter.PublicLetterReportRepository;
import com.pokeletter.publicletter.PublicLetterRepository;
import com.pokeletter.unite.UniteLetter;
import com.pokeletter.unite.UniteLetterReport;
import com.pokeletter.unite.UniteLetterReportRepository;
import com.pokeletter.unite.UniteLetterRepository;
import com.pokeletter.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 공용 편지와 유나이트 편지 신고 (POL-RPT, TD-17·18).
 *
 * <ul>
 * <li>로그인한 회원만 한다. 사유는 받지 않는다. 자기 편지도 신고할 수 있다
 * <li>같은 사람이 다시 신고해도 1건이고 응답은 같다 ({@code 204})
 * <li>저장한 뒤 신고가 {@value #HIDE_THRESHOLD}건 이상이고 운영자 확인({@code reviewed_at})이 없으면 숨긴다
 * <li>편지 행을 잠근 뒤 저장하고 센다. 4·5번째 신고가 동시에 와도 숨김을 놓치지 않는다
 * <li>격리 수준은 READ COMMITTED다. MySQL 기본(REPEATABLE READ)은 트랜잭션의 첫 일반 조회 때 본 데이터를 끝까지
 * 보므로, 잠금을 기다리는 동안 먼저 커밋된 신고를 세지 못해 5건째에도 숨기지 않는다 (동시 신고 테스트로 확인)
 * </ul>
 */
@Service
class ReportService {

	/** 자동으로 숨기는 신고 수 (POL-RPT-02). */
	static final int HIDE_THRESHOLD = 5;

	private final PublicLetterRepository publicLetterRepository;

	private final PublicLetterReportRepository publicLetterReportRepository;

	private final UniteLetterRepository uniteLetterRepository;

	private final UniteLetterReportRepository uniteLetterReportRepository;

	private final UserRepository userRepository;

	ReportService(PublicLetterRepository publicLetterRepository,
			PublicLetterReportRepository publicLetterReportRepository, UniteLetterRepository uniteLetterRepository,
			UniteLetterReportRepository uniteLetterReportRepository, UserRepository userRepository) {
		this.publicLetterRepository = publicLetterRepository;
		this.publicLetterReportRepository = publicLetterReportRepository;
		this.uniteLetterRepository = uniteLetterRepository;
		this.uniteLetterReportRepository = uniteLetterReportRepository;
		this.userRepository = userRepository;
	}

	/** 숨긴 편지와 탈퇴 유예 중인 작성자의 편지는 없는 편지로 본다 (POL-PUB-07, 12). */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	void reportPublicLetter(long letterId, Long reporterId) {
		requireActive(reporterId);
		PublicLetter letter = publicLetterRepository.findByIdForUpdate(letterId)
			.filter(found -> !found.isHidden() && !found.getAuthor().isWithdrawing())
			.orElseThrow(() -> new ApiException(ErrorCode.LETTER_NOT_FOUND));
		PublicLetterReport.Key key = new PublicLetterReport.Key(letterId, reporterId);
		if (publicLetterReportRepository.existsById(key)) {
			return;
		}
		publicLetterReportRepository.saveAndFlush(new PublicLetterReport(letterId, reporterId));
		if (publicLetterReportRepository.countByIdPublicLetterId(letterId) >= HIDE_THRESHOLD) {
			letter.hideByReports();
		}
	}

	@Transactional(isolation = Isolation.READ_COMMITTED)
	void reportUniteLetter(long letterId, Long reporterId) {
		requireActive(reporterId);
		UniteLetter letter = uniteLetterRepository.findByIdForUpdate(letterId)
			.filter(found -> !found.isHidden())
			.orElseThrow(() -> new ApiException(ErrorCode.LETTER_NOT_FOUND));
		UniteLetterReport.Key key = new UniteLetterReport.Key(letterId, reporterId);
		if (uniteLetterReportRepository.existsById(key)) {
			return;
		}
		uniteLetterReportRepository.saveAndFlush(new UniteLetterReport(letterId, reporterId));
		if (uniteLetterReportRepository.countByIdUniteLetterId(letterId) >= HIDE_THRESHOLD) {
			letter.hideByReports();
		}
	}

	/** 탈퇴 유예 중인 계정의 남은 세션은 로그인하지 않은 것으로 본다 ({@code GET /me}와 같다). */
	private void requireActive(Long userId) {
		userRepository.findById(userId)
			.filter(user -> !user.isWithdrawing())
			.orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
	}

}
