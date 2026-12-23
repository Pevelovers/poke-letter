package com.pokeletter.publicletter;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

/**
 * 공용 편지. "보이는 편지"는 숨기지 않았고 작성자가 탈퇴 유예 중이 아닌 편지다. 목록·편지 수·답장 어디서나 이 기준을
 * 쓴다 (POL-PUB-07, 12).
 */
public interface PublicLetterRepository extends JpaRepository<PublicLetter, Long> {

	/** 보이는 편지가 있는 포켓몬과 편지 수. 편지 수 많은 순, 같으면 도감 번호 순. */
	@Query("""
			select new com.pokeletter.publicletter.PokemonTreeCount(l.dexNo, count(l))
			from PublicLetter l join l.author a
			where l.hidden = false and a.withdrawnAt is null
			group by l.dexNo
			order by count(l) desc, l.dexNo asc""")
	List<PokemonTreeCount> countVisibleByDexNo();

	/** 구간 [from, to) 안의 보이는 편지 수. 랜딩 인기 트리 집계용 (POL-LND-01). 편지 수 많은 순. */
	@Query("""
			select new com.pokeletter.publicletter.PokemonTreeCount(l.dexNo, count(l))
			from PublicLetter l join l.author a
			where l.hidden = false and a.withdrawnAt is null and l.createdAt >= :from and l.createdAt < :to
			group by l.dexNo
			order by count(l) desc, l.dexNo asc""")
	List<PokemonTreeCount> countVisibleByDexNoBetween(Instant from, Instant to);

	/** 트리의 보이는 편지. 최근 편지부터 (US-16). 작성자와 볼을 함께 읽는다. */
	@Query(value = """
			select l from PublicLetter l join fetch l.author a join fetch l.ball
			where l.dexNo = :dexNo and l.hidden = false and a.withdrawnAt is null
			order by l.createdAt desc, l.id desc""",
			countQuery = """
					select count(l) from PublicLetter l join l.author a
					where l.dexNo = :dexNo and l.hidden = false and a.withdrawnAt is null""")
	Page<PublicLetter> findVisibleByDexNo(Integer dexNo, Pageable pageable);

	/**
	 * 내가 쓴 편지 중 숨기지 않은 편지. 최근 편지부터 (#406). 볼을 함께 읽는다. 작성자 본인이 로그인해 있으므로 탈퇴 유예
	 * 조건은 보지 않는다.
	 */
	@Query(value = """
			select l from PublicLetter l join fetch l.ball
			where l.author.id = :authorId and l.hidden = false
			order by l.createdAt desc, l.id desc""",
			countQuery = """
					select count(l) from PublicLetter l
					where l.author.id = :authorId and l.hidden = false""")
	Page<PublicLetter> findMineNotHidden(Long authorId, Pageable pageable);

	/** 보이는 편지 하나. 작성자와 볼을 함께 읽는다. */
	@Query("""
			select l from PublicLetter l join fetch l.author a join fetch l.ball
			where l.id = :id and l.dexNo = :dexNo and l.hidden = false and a.withdrawnAt is null""")
	Optional<PublicLetter> findVisible(Long id, Integer dexNo);

	/** 같은 작성자의 같은 요청 번호로 저장된 편지 (POL-PUB-11). 볼을 함께 읽는다. */
	@Query("select l from PublicLetter l join fetch l.ball where l.author.id = :authorId and l.requestId = :requestId")
	Optional<PublicLetter> findByAuthorIdAndRequestId(Long authorId, String requestId);

	/** 신고를 저장하고 세는 동안 같은 편지의 다른 신고를 기다리게 한다. 편지 행만 잠근다. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select l from PublicLetter l where l.id = :id")
	Optional<PublicLetter> findByIdForUpdate(Long id);

	/** 3시간 구간 한도용. 숨긴 편지도 센다 (한도는 보낸 횟수다). */
	long countByAuthorIdAndCreatedAtGreaterThanEqual(Long authorId, Instant since);

	boolean existsByAuthorIdAndDexNoAndCreatedAtGreaterThanEqual(Long authorId, Integer dexNo, Instant since);

	/**
	 * 답장 계산용. 이 작성자가 숨기지 않은 편지를 보낸 포켓몬마다 가장 이른 편지 시각 (POL-PUB-07). 작성자는 트리 주인 본인이라
	 * 탈퇴 유예 조건은 넣지 않는다 (유예 중이면 트리가 보이지 않는다).
	 */
	@Query("""
			select new com.pokeletter.publicletter.ReplySource(l.dexNo, min(l.createdAt))
			from PublicLetter l
			where l.author.id = :authorId and l.hidden = false
			group by l.dexNo""")
	List<ReplySource> findReplySources(Long authorId);

	/** 이 포켓몬에게 보낸 숨기지 않은 편지 중 가장 이른 시각. 없으면 {@code null}. */
	@Query("""
			select min(l.createdAt) from PublicLetter l
			where l.author.id = :authorId and l.dexNo = :dexNo and l.hidden = false""")
	Instant findFirstVisibleLetterAt(Long authorId, Integer dexNo);

	/** 이 포켓몬의 답장이 예약됐는지: 숨기지 않은 편지가 있다 (US-14 E3). */
	boolean existsByAuthorIdAndDexNoAndHiddenFalse(Long authorId, Integer dexNo);

}
