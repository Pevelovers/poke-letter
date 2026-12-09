package com.pokeletter.publicletter;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReplyTextRepository extends JpaRepository<ReplyText, Long> {

	/** 이 포켓몬의 고유 답장 문구. */
	Optional<ReplyText> findByDexNo(Integer dexNo);

	/** 공통 문구 ({@code dex_no}가 {@code NULL}). */
	Optional<ReplyText> findFirstByDexNoIsNull();

}
