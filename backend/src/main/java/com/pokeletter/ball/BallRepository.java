package com.pokeletter.ball;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BallRepository extends JpaRepository<Ball, Integer> {

	List<Ball> findAllByActiveTrueOrderBySortOrder();

}
