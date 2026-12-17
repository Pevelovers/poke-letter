package com.pokeletter.global;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** dev 프로필에서 여는 API 문서. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class ApiDocsTests {

	@Autowired
	MockMvc mockMvc;

	@Test
	void dev_프로필에서는_인증_없이_API_문서가_열린다() throws Exception {
		mockMvc.perform(get("/v3/api-docs"))
			.andExpect(jsonPath("$.components.schemas.PrivateTreeResponse.additionalProperties").value(false))
			.andExpect(jsonPath("$.components.schemas.PrivateTreeResponse.properties.decorations").exists())
			.andExpect(jsonPath("$.paths['/api/v1/trees/{treeId}/settings'].patch").exists())
			.andExpect(jsonPath("$.components.schemas.PrivateTreeResponse.properties.messageCount").doesNotHaveJsonPath())
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.info.title").value("PokeLetter API"))
			.andExpect(jsonPath("$.info.version").value("v1"))
			.andExpect(jsonPath("$.components.securitySchemes.session.in").value("cookie"))
			.andExpect(jsonPath("$.components.securitySchemes.csrf.name").value("X-XSRF-TOKEN"));
	}

	@Test
	void dev_프로필에서는_Swagger_UI가_열린다() throws Exception {
		mockMvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
	}

}
