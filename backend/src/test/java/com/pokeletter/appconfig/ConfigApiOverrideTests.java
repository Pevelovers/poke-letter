package com.pokeletter.appconfig;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

/** 환경 변수로 바꾼 설정이 {@code GET /api/v1/config}에 그대로 나온다. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = {
		"pokeletter.app.reveal-at=2026-12-24T15:00:00Z",
		"pokeletter.app.character-pack=ornament",
		"pokeletter.app.notice=  12월 2일 새벽 점검 예정이에요  ",
		"pokeletter.auth.enabled-providers=KAKAO, naver",
})
@AutoConfigureMockMvc
class ConfigApiOverrideTests {

	@Autowired
	MockMvc mockMvc;

	@Test
	void 바꾼_설정이_응답에_나온다() throws Exception {
		mockMvc.perform(get("/api/v1/config"))
			.andExpect(status().isOk())
			// UTC로 넣어도 한국 시간 오프셋으로 준다
			.andExpect(jsonPath("$.revealAt").value("2026-12-25T00:00:00+09:00"))
			.andExpect(jsonPath("$.characterPack").value("ornament"))
			.andExpect(jsonPath("$.notice").value("12월 2일 새벽 점검 예정이에요"))
			.andExpect(jsonPath("$.loginProviders", contains("kakao", "naver")));
	}

}
