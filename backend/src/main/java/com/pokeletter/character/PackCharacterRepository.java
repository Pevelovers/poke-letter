package com.pokeletter.character;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PackCharacterRepository extends JpaRepository<PackCharacter, Integer> {

	List<PackCharacter> findAllByPackAndActiveTrueOrderBySortOrder(String pack);

	Optional<PackCharacter> findByIdAndPackAndActiveTrue(Integer id, String pack);

	/** 종을 대표하는 기본 폼. 공용 트리의 {@code pokemon} 객체에 쓴다 (POL-PUB-01). */
	Optional<PackCharacter> findFirstByPackAndDexNoAndForm(String pack, Integer dexNo, String form);

}
