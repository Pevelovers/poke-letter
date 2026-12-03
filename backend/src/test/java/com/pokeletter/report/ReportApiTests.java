package com.pokeletter.report;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.auth.OAuth2LoginUser;
import com.pokeletter.ball.Ball;
import com.pokeletter.ball.BallRepository;
import com.pokeletter.publicletter.PublicLetter;
import com.pokeletter.publicletter.PublicLetterReportRepository;
import com.pokeletter.publicletter.PublicLetterRepository;
import com.pokeletter.unite.UniteCharacter;
import com.pokeletter.unite.UniteCharacterRepository;
import com.pokeletter.unite.UniteLetter;
import com.pokeletter.unite.UniteLetterReportRepository;
import com.pokeletter.unite.UniteLetterRepository;
import com.pokeletter.user.Provider;
import com.pokeletter.user.User;
import com.pokeletter.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/** 공용·유나이트 편지 신고와 자동 숨김 (POL-RPT, TD-17·18, #108). 동시 신고는 {@link ReportConcurrencyTests}. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReportApiTests {

	@Autowired
	MockMvc mockMvc;

	@Autowired
	UserRepository userRepository;

	@Autowired
	PublicLetterRepository publicLetterRepository;

	@Autowired
	PublicLetterReportRepository publicLetterReportRepository;

	@Autowired
	UniteLetterRepository uniteLetterRepository;

	@Autowired
	UniteLetterReportRepository uniteLetterReportRepository;

	@Autowired
	UniteCharacterRepository uniteCharacterRepository;

	@Autowired
	BallRepository ballRepository;

	@Autowired
	EntityManager entityManager;

	private User author;

	private PublicLetter letter;

	private UniteLetter uniteLetter;

	@BeforeEach
	void 편지를_만든다() {
		Ball ball = ballRepository.save(new Ball(4, "poke-ball", "몬스터볼", "https://img/items/poke-ball.png", 1));
		author = user("author");
		letter = publicLetterRepository
			.saveAndFlush(new PublicLetter(author, 25, "피카츄 안녕", ball, UUID.randomUUID().toString()));
		UniteCharacter absol = uniteCharacterRepository
			.save(new UniteCharacter(35900, 359, "base", "앱솔", "absol", 1));
		uniteLetter = uniteLetterRepository
			.saveAndFlush(new UniteLetter(UUID.randomUUID().toString(), "트레이너", "고마웠어", absol));
	}

	// --- 공용 편지

	@Test
	void 신고하면_204이고_1건이_저장된다() throws Exception {
		User reporter = user("reporter");

		reportPublic(reporter, letter.getId()).andExpect(status().isNoContent());

		assertThat(publicLetterReportRepository.countByIdPublicLetterId(letter.getId())).isEqualTo(1);
		assertThat(reloadPublic().isHidden()).isFalse();
	}

	@Test
	void 같은_사람이_다시_신고해도_204이고_1건이다() throws Exception {
		User reporter = user("reporter");

		reportPublic(reporter, letter.getId()).andExpect(status().isNoContent());
		reportPublic(reporter, letter.getId()).andExpect(status().isNoContent());

		assertThat(publicLetterReportRepository.countByIdPublicLetterId(letter.getId())).isEqualTo(1);
	}

	@Test
	void 자기_편지도_신고할_수_있다() throws Exception {
		reportPublic(author, letter.getId()).andExpect(status().isNoContent());

		assertThat(publicLetterReportRepository.countByIdPublicLetterId(letter.getId())).isEqualTo(1);
	}

	@Test
	void 다섯_번째_신고에서_숨긴다() throws Exception {
		for (int i = 1; i <= 4; i++) {
			reportPublic(user("reporter" + i), letter.getId()).andExpect(status().isNoContent());
		}
		assertThat(reloadPublic().isHidden()).isFalse();

		// 같은 사람의 중복 신고는 세지 않는다
		reportPublic(userRepository.findByProviderAndProviderUserId(Provider.KAKAO, "reporter1").orElseThrow(),
				letter.getId());
		assertThat(reloadPublic().isHidden()).isFalse();

		reportPublic(user("reporter5"), letter.getId()).andExpect(status().isNoContent());
		assertThat(reloadPublic().isHidden()).isTrue();
	}

	@Test
	void 운영자가_확인한_편지는_신고가_5건이어도_숨기지_않는다() throws Exception {
		entityManager.createNativeQuery("UPDATE public_letters SET reviewed_at = NOW(6) WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.clear();

		for (int i = 1; i <= 5; i++) {
			reportPublic(user("reporter" + i), letter.getId()).andExpect(status().isNoContent());
		}

		assertThat(reloadPublic().isHidden()).isFalse();
		assertThat(publicLetterReportRepository.countByIdPublicLetterId(letter.getId())).isEqualTo(5);
	}

	@Test
	void 숨긴_편지_없는_편지_탈퇴_유예_중인_작성자의_편지는_404다() throws Exception {
		User reporter = user("reporter");
		reportPublic(reporter, 999_999L).andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));

		author.requestWithdrawal(Instant.now());
		userRepository.saveAndFlush(author);
		reportPublic(reporter, letter.getId()).andExpect(status().isNotFound());

		author.cancelWithdrawal();
		userRepository.saveAndFlush(author);
		entityManager.createNativeQuery("UPDATE public_letters SET hidden = TRUE WHERE id = :id")
			.setParameter("id", letter.getId())
			.executeUpdate();
		entityManager.clear();
		reportPublic(reporter, letter.getId()).andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));

		assertThat(publicLetterReportRepository.count()).isZero();
	}

	@Test
	void 로그인하지_않으면_401_CSRF가_없으면_403이다() throws Exception {
		mockMvc.perform(post("/api/v1/public-letters/{letterId}/reports", letter.getId()).with(csrf()))
			.andExpect(status().isUnauthorized());
		mockMvc.perform(post("/api/v1/public-letters/{letterId}/reports", letter.getId()).with(loginAs(author)))
			.andExpect(status().isForbidden());
		mockMvc.perform(post("/api/v1/unite-letters/{letterId}/reports", uniteLetter.getId()).with(csrf()))
			.andExpect(status().isUnauthorized());

		assertThat(publicLetterReportRepository.count()).isZero();
		assertThat(uniteLetterReportRepository.count()).isZero();
	}

	@Test
	void 탈퇴_유예_중인_계정의_남은_세션은_401이다() throws Exception {
		User reporter = user("reporter");
		reporter.requestWithdrawal(Instant.now());
		userRepository.saveAndFlush(reporter);

		reportPublic(reporter, letter.getId()).andExpect(status().isUnauthorized());
	}

	// --- 유나이트 편지

	@Test
	void 유나이트_편지도_다섯_번째_신고에서_숨기고_중복은_1건이다() throws Exception {
		User first = user("reporter1");
		reportUnite(first, uniteLetter.getId()).andExpect(status().isNoContent());
		reportUnite(first, uniteLetter.getId()).andExpect(status().isNoContent());
		assertThat(uniteLetterReportRepository.countByIdUniteLetterId(uniteLetter.getId())).isEqualTo(1);

		for (int i = 2; i <= 4; i++) {
			reportUnite(user("reporter" + i), uniteLetter.getId()).andExpect(status().isNoContent());
		}
		assertThat(reloadUnite().isHidden()).isFalse();

		reportUnite(user("reporter5"), uniteLetter.getId()).andExpect(status().isNoContent());
		assertThat(reloadUnite().isHidden()).isTrue();

		// 숨긴 뒤에는 없는 편지다
		reportUnite(user("reporter6"), uniteLetter.getId()).andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));
	}

	@Test
	void 운영자가_확인한_유나이트_편지는_숨기지_않는다() throws Exception {
		entityManager.createNativeQuery("UPDATE unite_letters SET reviewed_at = NOW(6) WHERE id = :id")
			.setParameter("id", uniteLetter.getId())
			.executeUpdate();
		entityManager.clear();

		for (int i = 1; i <= 5; i++) {
			reportUnite(user("reporter" + i), uniteLetter.getId()).andExpect(status().isNoContent());
		}

		assertThat(reloadUnite().isHidden()).isFalse();
	}

	@Test
	void 없는_유나이트_편지는_404다() throws Exception {
		reportUnite(user("reporter"), 999_999L).andExpect(status().isNotFound())
			.andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));
	}

	private PublicLetter reloadPublic() {
		entityManager.flush();
		entityManager.clear();
		return publicLetterRepository.findById(letter.getId()).orElseThrow();
	}

	private UniteLetter reloadUnite() {
		entityManager.flush();
		entityManager.clear();
		return uniteLetterRepository.findById(uniteLetter.getId()).orElseThrow();
	}

	private User user(String providerUserId) {
		return userRepository.saveAndFlush(new User(Provider.KAKAO, providerUserId));
	}

	private ResultActions reportPublic(User reporter, long letterId) throws Exception {
		return mockMvc
			.perform(post("/api/v1/public-letters/{letterId}/reports", letterId).with(loginAs(reporter)).with(csrf()));
	}

	private ResultActions reportUnite(User reporter, long letterId) throws Exception {
		return mockMvc
			.perform(post("/api/v1/unite-letters/{letterId}/reports", letterId).with(loginAs(reporter)).with(csrf()));
	}

	static RequestPostProcessor loginAs(User user) {
		OAuth2LoginUser principal = new OAuth2LoginUser(user.getId(), user.getProvider());
		Authentication token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(),
				user.getProvider().name().toLowerCase());
		return authentication(token);
	}

}
