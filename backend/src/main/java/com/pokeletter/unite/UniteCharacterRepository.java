package com.pokeletter.unite;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UniteCharacterRepository extends JpaRepository<UniteCharacter, Integer> {

	/** 선택 화면 목록. 활성 포켓몬만, 정해진 순서로 (F-UNI-03). */
	List<UniteCharacter> findAllByActiveTrueOrderBySortOrder();

	Optional<UniteCharacter> findByIdAndActiveTrue(Integer id);

}
