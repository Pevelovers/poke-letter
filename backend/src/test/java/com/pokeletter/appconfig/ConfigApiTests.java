package com.pokeletter.appconfig;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** 기본 설정으로 띄운 {@code GET /api/v1/config}. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class ConfigApiTests {

	@Autowired
	MockMvc mockMvc;

	@MockitoBean
	Clock clock;

	@BeforeEach
	void 서버_시각을_고정한다() {
		given(clock.instant()).willReturn(Instant.parse("2026-12-01T01:00:00Z"));
		given(clock.getZone()).willReturn(ZoneId.of("Asia/Seoul"));
	}

	@Test
	void 로그인_없이_기본_설정을_받는다() throws Exception {
		mockMvc.perform(get("/api/v1/config"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.revealAt").value("2026-12-25T00:00:00+09:00"))
			.andExpect(jsonPath("$.loginProviders", contains("google", "kakao")))
			.andExpect(jsonPath("$.characterPack").value("pokemon"))
			.andExpect(jsonPath("$", hasKey("notice")))
			.andExpect(jsonPath("$.notice").value(nullValue()))
			.andExpect(jsonPath("$.uniteCloseAt").value("2027-03-23T09:00:00+09:00"));
	}

	@Test
	void 서버_시각은_한국_시간_오프셋으로_준다() throws Exception {
		mockMvc.perform(get("/api/v1/config"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.serverTime").value("2026-12-01T10:00:00+09:00"));
	}

}
