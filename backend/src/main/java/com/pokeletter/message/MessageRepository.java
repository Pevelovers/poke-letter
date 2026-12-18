package com.pokeletter.message;

import java.util.List;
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

	/** 트리 화면의 장식 한 페이지. 최신순 (POL-TRE-04). 볼과 캐릭터를 함께 읽는다. */
	@EntityGraph(attributePaths = { "ball", "character" })
	Page<Message> findByTreeIdOrderByCreatedAtDescIdDesc(Long treeId, Pageable pageable);

	/** 받은 포켓몬 모아보기용 트리의 편지 전부. 받은 순이다. 캐릭터를 함께 읽는다 (트리당 최대 200통). */
	@EntityGraph(attributePaths = "character")
	List<Message> findAllByTreeIdOrderByCreatedAtAscIdAsc(Long treeId);

}
