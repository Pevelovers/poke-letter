package com.pokeletter.character;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** 대체 팩이 켜져 있을 때. 대체 팩은 아직 없으므로(#74) 포켓몬이 보이지 않게 빈 목록을 준다. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = "pokeletter.app.character-pack=ornament")
@AutoConfigureMockMvc
@Transactional
class OrnamentPackListApiTests {

	@Autowired
	MockMvc mockMvc;

	@Autowired
	PackCharacterRepository characterRepository;

	@Autowired
	BallRepository ballRepository;

	@Test
	void 대체_팩이면_포켓몬과_볼을_내려주지_않는다() throws Exception {
		characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄", "https://example.com/25.png",
				(short) 1, "electric", null, 1));
		ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://example.com/poke-ball.png", 1));

		mockMvc.perform(get("/api/v1/characters"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pack").value("ornament"))
			.andExpect(jsonPath("$.characters", hasSize(0)));
		mockMvc.perform(get("/api/v1/balls"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pack").value("ornament"))
			.andExpect(jsonPath("$.balls", hasSize(0)));
	}

}
