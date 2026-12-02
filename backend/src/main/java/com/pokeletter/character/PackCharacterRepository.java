package com.pokeletter.character;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PackCharacterRepository extends JpaRepository<PackCharacter, Integer> {

	List<PackCharacter> findAllByPackAndActiveTrueOrderBySortOrder(String pack);

}
