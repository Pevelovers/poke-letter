package com.pokeletter.tree;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface TreeRepository extends JpaRepository<Tree, Long> {

	Optional<Tree> findByPublicId(String publicId);

	/**
	 * 남에게 보여 줄 트리. 트리 주인이 탈퇴 유예 중이면 없는 트리로 본다 (POL-PRV-03). 주인 계정을 함께 읽는다.
	 */
	@Query("select t from Tree t join fetch t.owner o where t.publicId = :publicId and o.withdrawnAt is null")
	Optional<Tree> findVisibleByPublicId(String publicId);

	boolean existsByOwnerId(Long ownerId);

	Optional<Tree> findByOwnerId(Long ownerId);

	/**
	 * 트리 행을 잠그고 읽는다 ({@code SELECT ... FOR UPDATE}). 같은 트리에 대한 메시지 저장을 차례로 처리해 200개 제한과
	 * 중복 저장 방지를 지킨다 (POL-ABU-03, #81).
	 */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select t from Tree t where t.id = :id")
	Optional<Tree> findByIdForUpdate(Long id);

}
