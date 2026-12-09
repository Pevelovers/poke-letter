package com.pokeletter.character;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PackCharacterRepository extends JpaRepository<PackCharacter, Integer> {

	List<PackCharacter> findAllByPackAndActiveTrueOrderBySortOrder(String pack);

	Optional<PackCharacter> findByIdAndPackAndActiveTrue(Integer id, String pack);

	/** 종을 대표하는 기본 폼. 공용 트리의 {@code pokemon} 객체에 쓴다 (POL-PUB-01). */
	Optional<PackCharacter> findFirstByPackAndDexNoAndForm(String pack, Integer dexNo, String form);

	/** 여러 종의 기본 폼을 한 번에 읽는다. 내 트리의 답장 목록에 쓴다. */
	List<PackCharacter> findAllByPackAndFormAndDexNoIn(String pack, String form, Collection<Integer> dexNos);

}
