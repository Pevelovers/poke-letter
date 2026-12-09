package com.pokeletter.ball;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BallRepository extends JpaRepository<Ball, Integer> {

	List<Ball> findAllByActiveTrueOrderBySortOrder();

	Optional<Ball> findByIdAndActiveTrue(Integer id);

	/** 포켓몬 답장의 몬스터볼({@code poke-ball})처럼 볼을 정해 둔 곳에서 쓴다. 활성 여부와 상관없다. */
	Optional<Ball> findByItemKey(String itemKey);

}
