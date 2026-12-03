package com.pokeletter.publicletter;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicLetterReportRepository extends JpaRepository<PublicLetterReport, PublicLetterReport.Key> {

	long countByIdPublicLetterId(Long publicLetterId);

}
