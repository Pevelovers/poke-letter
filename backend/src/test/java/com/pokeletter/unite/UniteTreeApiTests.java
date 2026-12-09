package com.pokeletter.unite;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** 유나이트 작별 트리 (명세 7장, #119). */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class UniteTreeApiTests {

	private static final ZoneId KST = ZoneId.of("Asia/Seoul");

	private static final Instant BEFORE_REVEAL = kst("2026-12-20T15:00:00");

	private static final Instant REVEAL = kst("2026-12-25T00:00:00");

	/** 유나이트 접수 마감 (application.yml 기본값) */
	private static final Instant UNITE_CLOSE = kst("2027-03-23T09:00:00");

	private static final int ABSOL = 35900;

	private static final int PIKACHU = 2500;

	/** 테스트마다 다른 IP로 보내 횟수 제한(1분 5회)이 다른 테스트에 번지지 않게 한다. */
	private static final AtomicInteger IP = new AtomicInteger();

	@Autowired
	MockMvc mockMvc;

	@Autowired
	JsonMapper jsonMapper;

	@Autowired
	UniteCharacterRepository characterRepository;

	@Autowired
	UniteLetterRepository letterRepository;

	@Autowired
	EntityManager entityManager;

	@MockitoBean
	Clock clock;

	private UniteCharacter absol;

	private UniteCharacter pikachu;

	private String ip;

	@BeforeEach
	void 유나이트_포켓몬을_만든다() {
		now(BEFORE_REVEAL);
		pikachu = characterRepository.save(new UniteCharacter(PIKACHU, 25, "base", "피카츄", "pikachu", 2));
		absol = characterRepository.save(new UniteCharacter(ABSOL, 359, "base", "앱솔", "absol", 1));
		characterRepository.save(new UniteCharacter(14500, 145, "base", "썬더", "zapdos", 3));
		entityManager.flush();
		entityManager.createNativeQuery("UPDATE unite_characters SET active = FALSE WHERE id = 14500").executeUpdate();
		entityManager.clear();
		ip = "10.9." + (IP.incrementAndGet() / 250) + "." + (IP.get() % 250 + 1);
	}

	// --- 포켓몬 목록

	@Test
	void 포켓몬_목록은_활성_포켓몬을_순서대로_slug로_만든_이미지와_준다() throws Exception {
		mockMvc.perform(get("/api/v1/unite-characters"))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "max-age=86400, public"))
			.andExpect(header().exists("ETag"))
			.andExpect(jsonPath("$.characters", hasSize(2)))
			.andExpect(jsonPath("$.characters[0].uniteCharacterId").value(ABSOL))
			.andExpect(jsonPath("$.characters[0].dexNo").value(359))
			.andExpect(jsonPath("$.characters[0].name").value("앱솔"))
			.andExpect(jsonPath("$.characters[0].slug").value("absol"))
			.andExpect(jsonPath("$.characters[0].imageUrl").value("/unite/full/absol.webp"))
			.andExpect(jsonPath("$.characters[0].stampImageUrl").value("/unite/stamp/absol.webp"))
			.andExpect(jsonPath("$.characters[1].slug").value("pikachu"));
	}

	// --- 트리 보기

	@Test
	void 트리는_숨긴_편지를_빼고_최근_편지부터_우표를_보여_준다() throws Exception {
		UniteLetter older = letter("먼저", absol, kst("2026-12-19T10:00:00"));
		UniteLetter newer = letter("나중", pikachu, kst("2026-12-19T21:14:00"));
		hide(letter("숨김", absol, kst("2026-12-19T22:00:00")));

		mockMvc.perform(get("/api/v1/unite-tree"))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "max-age=5, public"))
			.andExpect(jsonPath("$.revealed").value(false))
			.andExpect(jsonPath("$.acceptingLetters").value(true))
			.andExpect(jsonPath("$.closeAt").value("2027-03-23T09:00:00+09:00"))
			.andExpect(jsonPath("$.letterCount").value(2))
			.andExpect(jsonPath("$.decorations", hasSize(2)))
			.andExpect(jsonPath("$.decorations[0].letterId").value(newer.getId()))
			.andExpect(jsonPath("$.decorations[0].nickname").value("나중"))
			.andExpect(jsonPath("$.decorations[0].uniteCharacter.stampImageUrl").value("/unite/stamp/pikachu.webp"))
			.andExpect(jsonPath("$.decorations[0].createdAt").value("2026-12-19T21:14:00+09:00"))
			.andExpect(jsonPath("$.decorations[0]", not(hasKey("content"))))
			.andExpect(jsonPath("$.decorations[1].letterId").value(older.getId()))
			.andExpect(jsonPath("$.page.number").value(0))
			.andExpect(jsonPath("$.page.size").value(20))
			.andExpect(jsonPath("$.page.totalPages").value(1));
	}

	@Test
	void 페이지_크기는_요청한_size다() throws Exception {
		for (int i = 0; i < 3; i++) {
			letter("작성자" + i, absol, kst("2026-12-19T1" + i + ":00:00"));
		}

		mockMvc.perform(get("/api/v1/unite-tree").param("page", "1").param("size", "2"))
			.andExpect(jsonPath("$.decorations", hasSize(1)))
			.andExpect(jsonPath("$.decorations[0].nickname").value("작성자0"))
			.andExpect(jsonPath("$.page.size").value(2))
			.andExpect(jsonPath("$.page.totalPages").value(2));
	}

	@Test
	void size가_1에서_50_밖이거나_page가_음수면_400이다() throws Exception {
		mockMvc.perform(get("/api/v1/unite-tree").param("size", "0"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.fields.size").exists());
		mockMvc.perform(get("/api/v1/unite-tree").param("size", "51")).andExpect(status().isBadRequest());
		mockMvc.perform(get("/api/v1/unite-tree").param("page", "-1")).andExpect(status().isBadRequest());
	}

	@Test
	void 마감_시각부터는_편지를_받지_않는다고_알린다() throws Exception {
		now(UNITE_CLOSE);

		mockMvc.perform(get("/api/v1/unite-tree"))
			.andExpect(jsonPath("$.revealed").value(true))
			.andExpect(jsonPath("$.acceptingLetters").value(false));
	}

	// --- 편지 열기

	@Test
	void 공개_전에는_편지를_열_수_없다() throws Exception {
		UniteLetter letter = letter("레드", absol, kst("2026-12-19T10:00:00"));

		mockMvc.perform(get("/api/v1/unite-tree/letters/{letterId}", letter.getId()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("NOT_REVEALED"));
	}

	@Test
	void 공개_후에는_누구나_편지와_전신_이미지를_본다() throws Exception {
		UniteLetter letter = letter("레드", absol, kst("2026-12-19T10:00:00"));
		now(REVEAL);

		mockMvc.perform(get("/api/v1/unite-tree/letters/{letterId}", letter.getId()))
			.andExpect(status().isOk())
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.letterId").value(letter.getId()))
			.andExpect(jsonPath("$.nickname").value("레드"))
			.andExpect(jsonPath("$.content").value("3년 동안 고마웠어."))
			.andExpect(jsonPath("$.uniteCharacter.imageUrl").value("/unite/full/absol.webp"))
			.andExpect(jsonPath("$.createdAt").value("2026-12-19T10:00:00+09:00"));
	}

	@Test
	void 숨긴_편지와_없는_편지는_404다() throws Exception {
		UniteLetter hidden = hide(letter("숨김", absol, kst("2026-12-19T10:00:00")));
		now(REVEAL);

		mockMvc.perform(get("/api/v1/unite-tree/letters/{letterId}", hidden.getId()))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));
		mockMvc.perform(get("/api/v1/unite-tree/letters/{letterId}", 999_999))
			.andExpect(status().isNotFound());
	}

	// --- 작별 편지 쓰기

	@Test
	void 로그인과_CSRF_없이_쓰면_201과_우표_장식을_돌려준다() throws Exception {
		mockMvc.perform(write(body()))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.letterId").isNumber())
			.andExpect(jsonPath("$.nickname").value("유나이트3년차"))
			.andExpect(jsonPath("$.uniteCharacter.uniteCharacterId").value(ABSOL))
			.andExpect(jsonPath("$.uniteCharacter.stampImageUrl").value("/unite/stamp/absol.webp"))
			.andExpect(jsonPath("$.createdAt").isString())
			.andExpect(jsonPath("$", not(hasKey("content"))));

		assertThat(letterRepository.findAll()).singleElement().satisfies(letter -> {
			assertThat(letter.getContent()).isEqualTo("3년 동안 고마웠어.");
			assertThat(letter.isHidden()).isFalse();
		});
	}

	@Test
	void 욕설은_가려서_저장한다() throws Exception {
		mockMvc.perform(write(body("nickname", "씨발친구", "content", "이 씨 발 진짜")))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.nickname").value("**친구"));

		assertThat(letterRepository.findAll()).singleElement()
			.satisfies(letter -> assertThat(letter.getContent()).isEqualTo("이 * * 진짜"));
	}

	@Test
	void 가리기를_허락하지_않으면_422와_걸린_칸_이름만_주고_저장하지_않는다() throws Exception {
		mockMvc.perform(write(body("content", "씨발", "allowMasking", false)))
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_CONTENT"))
			.andExpect(jsonPath("$.fields.content").exists())
			.andExpect(jsonPath("$.fields", not(hasKey("nickname"))))
			.andExpect(content().string(not(org.hamcrest.Matchers.containsString("씨발"))));

		assertThat(letterRepository.count()).isZero();
	}

	@Test
	void 운영자_사칭_닉네임은_가리지_않고_거절한다() throws Exception {
		mockMvc.perform(write(body("nickname", "포케레터운영자")))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_NICKNAME"))
			.andExpect(jsonPath("$", not(hasKey("fields"))));
		// 글자 방향 문자를 끼워도 지운 뒤 검사한다 (#148)
		mockMvc.perform(write(body("nickname", "관‮리자")))
			.andExpect(jsonPath("$.code").value("INAPPROPRIATE_NICKNAME"));

		assertThat(letterRepository.count()).isZero();
	}

	@Test
	void 같은_요청_번호로_다시_보내면_200과_처음_편지를_돌려준다() throws Exception {
		String requestId = UUID.randomUUID().toString();
		String first = mockMvc.perform(write(body("requestId", requestId)))
			.andExpect(status().isCreated())
			.andReturn()
			.getResponse()
			.getContentAsString();

		mockMvc.perform(write(body("requestId", requestId, "nickname", "다른이름", "content", "다른 내용")))
			.andExpect(status().isOk())
			.andExpect(content().json(first));

		assertThat(letterRepository.count()).isEqualTo(1);
	}

	@Test
	void 마감_뒤에는_403이지만_마감_전에_저장된_편지의_재전송은_200이다() throws Exception {
		String requestId = UUID.randomUUID().toString();
		mockMvc.perform(write(body("requestId", requestId))).andExpect(status().isCreated());
		now(UNITE_CLOSE);

		mockMvc.perform(write(body()))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("LETTERS_CLOSED"));
		mockMvc.perform(write(body("requestId", requestId))).andExpect(status().isOk());
	}

	@Test
	void 비활성이거나_없는_유나이트_포켓몬은_404다() throws Exception {
		mockMvc.perform(write(body("uniteCharacterId", 14500)))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("UNITE_CHARACTER_NOT_FOUND"));
		mockMvc.perform(write(body("uniteCharacterId", 1)))
			.andExpect(jsonPath("$.code").value("UNITE_CHARACTER_NOT_FOUND"));
	}

	@Test
	void 입력값이_틀리면_400과_칸_이름을_준다() throws Exception {
		expectInvalid(body("requestId", "not-a-uuid"), "requestId");
		expectInvalid(body("nickname", "가".repeat(11)), "nickname");
		expectInvalid(body("nickname", "  "), "nickname");
		expectInvalid(body("content", "가".repeat(501)), "content");
		expectInvalid(body("uniteCharacterId", null), "uniteCharacterId");
	}

	@Test
	void 일분에_6번째_요청은_429이고_개인_트리_메시지와_따로_센다() throws Exception {
		// 같은 IP로 개인 트리 메시지를 보내도 유나이트 카운터는 늘지 않는다 (없는 트리라 404지만 횟수는 센다)
		for (int i = 0; i < 5; i++) {
			mockMvc.perform(post("/api/v1/trees/{treeId}/messages", "noSuchTree")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{}")
				.with(request -> {
					request.setRemoteAddr(ip);
					return request;
				}));
		}
		for (int i = 0; i < 5; i++) {
			mockMvc.perform(write(body())).andExpect(status().isCreated());
		}

		mockMvc.perform(write(body()))
			.andExpect(status().isTooManyRequests())
			.andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"))
			.andExpect(header().exists("Retry-After"));

		assertThat(letterRepository.count()).isEqualTo(5);
	}

	private void expectInvalid(Map<String, Object> body, String field) throws Exception {
		// 한 테스트에서 여러 번 보내므로 횟수 제한에 걸리지 않게 요청마다 IP를 바꾼다
		ip = "10.8." + (IP.incrementAndGet() / 250) + "." + (IP.get() % 250 + 1);
		mockMvc.perform(write(body))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("INVALID_INPUT"))
			.andExpect(jsonPath("$.fields." + field).exists());
	}

	private MockHttpServletRequestBuilder write(Map<String, Object> body) throws Exception {
		String remoteAddr = ip;
		return post("/api/v1/unite-tree/letters").contentType(MediaType.APPLICATION_JSON)
			.content(jsonMapper.writeValueAsString(body))
			.with(request -> {
				request.setRemoteAddr(remoteAddr);
				return request;
			});
	}

	/** 기본 요청 본문. 인자는 (칸 이름, 값) 쌍으로 덮어쓴다. */
	private static Map<String, Object> body(Object... overrides) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("requestId", UUID.randomUUID().toString());
		body.put("nickname", "유나이트3년차");
		body.put("content", "3년 동안 고마웠어.");
		body.put("uniteCharacterId", ABSOL);
		for (int i = 0; i < overrides.length; i += 2) {
			body.put((String) overrides[i], overrides[i + 1]);
		}
		return body;
	}

	/**
	 * 저장 시각은 원하는 시각으로 바꾼다. DB 칸은 KST 벽시계 시각이라 문자열로 넣는다. 날짜 타입으로 넣으면 JVM 시간대
	 * 기준으로 바뀌어 UTC인 CI에서 9시간 어긋난다.
	 */
	private UniteLetter letter(String nickname, UniteCharacter character, Instant createdAt) {
		UniteLetter letter = letterRepository
			.saveAndFlush(new UniteLetter(UUID.randomUUID().toString(), nickname, "3년 동안 고마웠어.", character));
		entityManager.createNativeQuery("UPDATE unite_letters SET created_at = CAST(:createdAt AS DATETIME(6)) WHERE id = :id")
			.setParameter("createdAt", LocalDateTime.ofInstant(createdAt, KST).toString())
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	private UniteLetter hide(UniteLetter letter) {
		entityManager.createNativeQuery("UPDATE unite_letters SET hidden = TRUE WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.refresh(letter);
		return letter;
	}

	private void now(Instant instant) {
		given(clock.instant()).willReturn(instant);
		given(clock.getZone()).willReturn(KST);
	}

	private static Instant kst(String localDateTime) {
		return LocalDateTime.parse(localDateTime).atZone(KST).toInstant();
	}

}
