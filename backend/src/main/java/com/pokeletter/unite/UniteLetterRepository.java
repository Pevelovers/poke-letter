package com.pokeletter.unite;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface UniteLetterRepository extends JpaRepository<UniteLetter, Long> {

	/** 신고를 저장하고 세는 동안 같은 편지의 다른 신고를 기다리게 한다. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select l from UniteLetter l where l.id = :id")
	Optional<UniteLetter> findByIdForUpdate(Long id);

}
