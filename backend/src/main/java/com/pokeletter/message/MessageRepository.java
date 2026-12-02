package com.pokeletter.message;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, Long> {

	long countByTreeId(Long treeId);

	/** 트리 화면의 장식 한 페이지. 오래된 순 (POL-TRE-04). 볼과 캐릭터를 함께 읽는다. */
	@EntityGraph(attributePaths = { "ball", "character" })
	Page<Message> findByTreeIdOrderByCreatedAtAscIdAsc(Long treeId, Pageable pageable);

}
