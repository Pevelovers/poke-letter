package com.pokeletter.character;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallListService;
import com.pokeletter.ball.BallRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** 포켓몬 팩의 {@code GET /api/v1/characters}, {@code GET /api/v1/balls}. 로그인 없이 부른다. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ListApiTests {

	private static final String SPRITE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/";

	@Autowired
	MockMvc mockMvc;

	@Autowired
	PackCharacterRepository characterRepository;

	@Autowired
	BallRepository ballRepository;

	@Autowired
	JdbcTemplate jdbcTemplate;

	@Autowired
	CharacterListService characterListService;

	@Autowired
	BallListService ballListService;

	@BeforeEach
	void 목록_데이터를_넣는다() {
		// 목록은 서버 메모리에 남으므로 테스트마다 비워 이 테스트의 데이터를 읽게 한다 (#31)
		characterListService.clearCache();
		ballListService.clearCache();
		characterRepository.deleteAll();
		ballRepository.deleteAll();
		// sort_order를 id와 다르게 넣어 정렬 기준을 확인한다
		characterRepository.save(new PackCharacter(2601, "pokemon", 26, "alola", "라이츄", SPRITE + "pokemon/10100.png",
				(short) 7, "electric", "psychic", 3));
		characterRepository.save(new PackCharacter(2500, "pokemon", 25, "base", "피카츄", SPRITE + "pokemon/25.png",
				(short) 1, "electric", null, 1));
		characterRepository.save(new PackCharacter(2600, "pokemon", 26, "base", "라이츄", SPRITE + "pokemon/26.png",
				(short) 1, "electric", null, 2));
		ballRepository.save(new Ball(1785, "hisui-poke-ball", "몬스터볼(히스이)", SPRITE + "items/hisui.png", 2));
		ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", SPRITE + "items/poke-ball.png", 1));
		// 아래 테스트가 JdbcTemplate으로 직접 고칠 수 있도록 DB에 반영해 둔다
		characterRepository.flush();
		ballRepository.flush();
	}

	@Test
	void 캐릭터_목록을_정렬_순서대로_돌려준다() throws Exception {
		mockMvc.perform(get("/api/v1/characters"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pack").value("pokemon"))
			.andExpect(jsonPath("$.characters[*].characterId").value(contains(2500, 2600, 2601)))
			.andExpect(jsonPath("$.characters[2].dexNo").value(26))
			.andExpect(jsonPath("$.characters[2].form").value("alola"))
			.andExpect(jsonPath("$.characters[2].name").value("라이츄"))
			.andExpect(jsonPath("$.characters[2].generation").value(7))
			.andExpect(jsonPath("$.characters[2].types").value(contains("electric", "psychic")))
			.andExpect(jsonPath("$.characters[0].types").value(contains("electric")))
			.andExpect(jsonPath("$.characters[2].imageUrl").value(SPRITE + "pokemon/10100.png"))
			.andExpect(jsonPath("$.characters[2].shinyImageUrl").value(SPRITE + "pokemon/shiny/10100.png"));
	}

	@Test
	void 볼_목록을_정렬_순서대로_돌려준다() throws Exception {
		mockMvc.perform(get("/api/v1/balls"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.pack").value("pokemon"))
			.andExpect(jsonPath("$.balls[*].ballId").value(contains(4, 1785)))
			.andExpect(jsonPath("$.balls[0].name").value("몬스터볼"))
			.andExpect(jsonPath("$.balls[0].imageUrl").value(SPRITE + "items/poke-ball.png"))
			.andExpect(jsonPath("$.balls[1].name").value("몬스터볼(히스이)"));
	}

	@Test
	void 비활성_항목은_빠진다() throws Exception {
		jdbcTemplate.update("UPDATE characters SET active = FALSE WHERE id = 2600");
		jdbcTemplate.update("UPDATE balls SET active = FALSE WHERE id = 1785");

		mockMvc.perform(get("/api/v1/characters"))
			.andExpect(jsonPath("$.characters[*].characterId").value(contains(2500, 2601)));
		mockMvc.perform(get("/api/v1/balls")).andExpect(jsonPath("$.balls[*].ballId").value(contains(4)));
	}

	@Test
	void 하루_캐시와_ETag를_붙이고_바뀌지_않았으면_304로_답한다() throws Exception {
		for (String path : new String[] { "/api/v1/characters", "/api/v1/balls" }) {
			String etag = mockMvc.perform(get(path))
				.andExpect(status().isOk())
				.andExpect(header().string("Cache-Control", "max-age=86400, public"))
				.andExpect(header().exists("ETag"))
				.andReturn()
				.getResponse()
				.getHeader("ETag");
			assertThat(etag).isNotBlank();

			mockMvc.perform(get(path).header("If-None-Match", etag)).andExpect(status().isNotModified());
		}
	}

	@Test
	void 서버_캐시는_DB가_바뀌어도_다시_읽지_않는다() throws Exception {
		String characterEtag = mockMvc.perform(get("/api/v1/characters")).andReturn().getResponse().getHeader("ETag");
		String ballEtag = mockMvc.perform(get("/api/v1/balls")).andReturn().getResponse().getHeader("ETag");
		jdbcTemplate.update("UPDATE characters SET active = FALSE WHERE id = 2600");
		ballRepository.saveAndFlush(new Ball(5, "great-ball", "슈퍼볼", SPRITE + "items/great-ball.png", 3));

		// 시드 후 앱을 다시 시작하기 전까지는 처음 읽은 목록 그대로다
		mockMvc.perform(get("/api/v1/characters").header("If-None-Match", characterEtag))
			.andExpect(status().isNotModified());
		mockMvc.perform(get("/api/v1/balls").header("If-None-Match", ballEtag)).andExpect(status().isNotModified());
		mockMvc.perform(get("/api/v1/characters"))
			.andExpect(jsonPath("$.characters[*].characterId").value(contains(2500, 2600, 2601)));
		mockMvc.perform(get("/api/v1/balls")).andExpect(jsonPath("$.balls", hasSize(2)));
	}

	@Test
	void 캐시를_비우면_바뀐_목록과_새_ETag를_준다() throws Exception {
		String before = mockMvc.perform(get("/api/v1/balls")).andReturn().getResponse().getHeader("ETag");
		ballRepository.saveAndFlush(new Ball(5, "great-ball", "슈퍼볼", SPRITE + "items/great-ball.png", 3));
		// 운영에서는 앱 재시작이 같은 일을 한다
		ballListService.clearCache();

		mockMvc.perform(get("/api/v1/balls").header("If-None-Match", before))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.balls", hasSize(3)));
	}

}
