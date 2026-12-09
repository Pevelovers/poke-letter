package com.pokeletter.unite;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface UniteCharacterRepository extends JpaRepository<UniteCharacter, Integer> {

	/** 선택 화면 목록. 활성 포켓몬만, 정해진 순서로 (F-UNI-03). */
	List<UniteCharacter> findAllByActiveTrueOrderBySortOrder();

	Optional<UniteCharacter> findByIdAndActiveTrue(Integer id);

	/** 시드에 없는 포켓몬은 지우지 않고 끈다. 이미 쓴 편지가 참조한다. */
	@Transactional
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("update UniteCharacter c set c.active = false where c.id not in :ids")
	int deactivateAllExcept(Collection<Integer> ids);

}
