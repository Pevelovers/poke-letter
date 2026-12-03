package com.pokeletter.message;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, Long> {

	long countByTreeId(Long treeId);

	/** 트리 주인이 여는 편지 하나. 다른 트리의 편지는 찾지 않는다. */
	@EntityGraph(attributePaths = { "ball", "character" })
	Optional<Message> findByIdAndTreeId(Long id, Long treeId);

	/** 같은 요청 번호로 이미 저장된 편지 (#81). 응답을 만들 볼과 캐릭터를 함께 읽는다. */
	@EntityGraph(attributePaths = { "ball", "character" })
	Optional<Message> findByTreeIdAndRequestId(Long treeId, String requestId);

	/** 트리 화면의 장식 한 페이지. 오래된 순 (POL-TRE-04). 볼과 캐릭터를 함께 읽는다. */
	@EntityGraph(attributePaths = { "ball", "character" })
	Page<Message> findByTreeIdOrderByCreatedAtAscIdAsc(Long treeId, Pageable pageable);

}
