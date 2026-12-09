package com.pokeletter.unite;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/** 유나이트 작별 편지. "보이는 편지"는 숨기지 않은 편지다. 작성자 계정이 없어 탈퇴 조건은 없다. */
public interface UniteLetterRepository extends JpaRepository<UniteLetter, Long> {

	/** 신고를 저장하고 세는 동안 같은 편지의 다른 신고를 기다리게 한다. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select l from UniteLetter l where l.id = :id")
	Optional<UniteLetter> findByIdForUpdate(Long id);

	/** 트리의 보이는 편지. 최근 편지부터. 주력 포켓몬을 함께 읽는다. */
	@Query(value = """
			select l from UniteLetter l join fetch l.uniteCharacter
			where l.hidden = false
			order by l.createdAt desc, l.id desc""",
			countQuery = "select count(l) from UniteLetter l where l.hidden = false")
	Page<UniteLetter> findVisible(Pageable pageable);

	/** 보이는 편지 하나. 주력 포켓몬을 함께 읽는다. */
	@Query("select l from UniteLetter l join fetch l.uniteCharacter where l.id = :id and l.hidden = false")
	Optional<UniteLetter> findVisible(Long id);

	/** 같은 요청 번호로 저장된 편지. 요청 번호는 표 전체에서 하나다. 숨긴 편지도 찾는다. */
	@Query("select l from UniteLetter l join fetch l.uniteCharacter where l.requestId = :requestId")
	Optional<UniteLetter> findByRequestId(String requestId);

}
