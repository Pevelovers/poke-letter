package com.pokeletter.publicletter;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReplyOpeningRepository extends JpaRepository<ReplyOpening, ReplyOpening.Key> {

	/** 이 사용자가 연 답장 전부. */
	List<ReplyOpening> findAllByIdUserId(Long userId);

}
