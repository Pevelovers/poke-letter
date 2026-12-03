package com.pokeletter.global;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.global.error.ApiException;
import com.pokeletter.global.error.ErrorCode;
import com.pokeletter.global.ratelimit.TooManyRequestsException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Import({ TestcontainersConfiguration.class, GlobalExceptionHandlerTests.ErrorTestController.class })
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
class GlobalExceptionHandlerTests {

	@Autowired
	MockMvc mockMvc;

	@Test
	void 비즈니스_예외는_에러_코드의_상태와_문구로_답한다() throws Exception {
		mockMvc.perform(get("/test/errors/api"))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("TREE_NOT_FOUND"))
			.andExpect(jsonPath("$.message").value("트리를 찾을 수 없어요."))
			.andExpect(jsonPath("$.fields").doesNotExist());
	}

	@Test
	void 비즈니스_예외의_fields를_그대로_담는다() throws Exception {
		mockMvc.perform(get("/test/errors/api-fields"))
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_CONTENT"))
			.andExpect(jsonPath("$.fields.content").value("부적절한 표현이 있어요."));
	}

	@Test
	void 횟수_제한_예외는_429와_Retry_After_헤더로_답한다() throws Exception {
		mockMvc.perform(get("/test/errors/too-many"))
			.andExpect(status().isTooManyRequests())
			.andExpect(header().string("Retry-After", "42"))
			.andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"));
	}

	@Test
	void 요청_본문_검증_실패는_400_INVALID_INPUT과_필드별_사유로_답한다() throws Exception {
		mockMvc.perform(post("/test/errors/body").with(csrf())
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"content\":\"\",\"nickname\":\"열한글자가넘는닉네임이에요\"}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.message").value("입력값을 확인해 주세요."))
			.andExpect(jsonPath("$.fields.content").value("내용을 입력해 주세요."))
			.andExpect(jsonPath("$.fields.nickname").value("1~10자로 입력해 주세요."));
	}

	@Test
	void 파라미터_검증_실패는_400_INVALID_INPUT과_필드별_사유로_답한다() throws Exception {
		mockMvc.perform(get("/test/errors/param").param("count", "11"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.fields.count").value("10 이하로 입력해 주세요."));
	}

	@Test
	void 읽을_수_없는_요청_본문은_400_INVALID_INPUT으로_답한다() throws Exception {
		mockMvc.perform(post("/test/errors/body").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.fields").doesNotExist());
	}

	@Test
	void 타입이_맞지_않는_파라미터는_400_INVALID_INPUT으로_답한다() throws Exception {
		mockMvc.perform(get("/test/errors/param").param("count", "abc"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"));
	}

	@Test
	void 지원하지_않는_메서드는_405와_상태_이름_코드로_답한다() throws Exception {
		mockMvc.perform(delete("/test/errors/api").with(csrf()))
			.andExpect(status().isMethodNotAllowed())
			.andExpect(jsonPath("$.code").value("METHOD_NOT_ALLOWED"));
	}

	@Test
	void 예상하지_못한_예외는_500_INTERNAL_ERROR로_답하고_내부_정보를_숨긴다() throws Exception {
		mockMvc.perform(get("/test/errors/unexpected"))
			.andExpect(status().isInternalServerError())
			.andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
			.andExpect(jsonPath("$.message").value("일시적인 오류가 발생했어요."))
			.andExpect(content().string(not(containsString("secret"))));
	}

	@TestConfiguration
	@RestController
	@RequestMapping("/test/errors")
	static class ErrorTestController {

		@GetMapping("/api")
		void api() {
			throw new ApiException(ErrorCode.TREE_NOT_FOUND);
		}

		@GetMapping("/api-fields")
		void apiFields() {
			throw new ApiException(ErrorCode.INAPPROPRIATE_CONTENT, Map.of("content", "부적절한 표현이 있어요."));
		}

		@GetMapping("/too-many")
		void tooMany() {
			throw new TooManyRequestsException(42);
		}

		@PostMapping("/body")
		void body(@Valid @RequestBody TestRequest request) {
		}

		@GetMapping("/param")
		void param(@RequestParam @Max(value = 10, message = "10 이하로 입력해 주세요.") int count) {
		}

		@GetMapping("/unexpected")
		void unexpected() {
			throw new IllegalStateException("secret internal detail");
		}

	}

	record TestRequest(@NotBlank(message = "내용을 입력해 주세요.") String content,
			@Size(min = 1, max = 10, message = "1~10자로 입력해 주세요.") String nickname) {
	}

}
