package com.pokeletter.unite;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UniteLetterReportRepository extends JpaRepository<UniteLetterReport, UniteLetterReport.Key> {

	long countByIdUniteLetterId(Long uniteLetterId);

}
