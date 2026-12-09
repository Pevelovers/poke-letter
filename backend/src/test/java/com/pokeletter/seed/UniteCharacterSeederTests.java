package com.pokeletter.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import com.pokeletter.TestcontainersConfiguration;
import com.pokeletter.seed.PokeApiModels.LocalizedName;
import com.pokeletter.seed.PokeApiModels.NamedResource;
import com.pokeletter.seed.PokeApiModels.Species;
import com.pokeletter.seed.PokeApiModels.UniteForm;
import com.pokeletter.seed.PokeApiModels.UnitePokemon;
import com.pokeletter.seed.PokeApiModels.Variety;
import com.pokeletter.unite.UniteCharacter;
import com.pokeletter.unite.UniteCharacterRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;

/** 유나이트 포켓몬 시드 (#118). 가짜 PokéAPI와 임시 이미지 폴더로 확인한다. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Transactional
class UniteCharacterSeederTests {

	@Autowired
	UniteCharacterRepository repository;

	@TempDir
	Path imageDir;

	FakePokeApi api;

	@BeforeEach
	void setUp() {
		repository.deleteAll();
		api = new FakePokeApi();
		api.species(6, "charizard", "리자몽");
		api.pokemon("charizard", true, "charizard", "", null);
		api.pokemon("charizard-mega-x", false, "charizard", "mega-x", "메가리자몽X");
		api.pokemon("charizard-mega-y", false, "charizard", "mega-y", "메가리자몽Y");
		api.species(38, "ninetales", "나인테일");
		api.pokemon("ninetales-alola", false, "ninetales", "alola", "알로라의 모습");
		api.species(25, "pikachu", "피카츄");
		api.pokemon("pikachu", true, "pikachu", "", null);
		// pokemon/aegislash는 없고 종의 기본 모습이 aegislash-shield다
		api.species(681, "aegislash", "킬가르도", "aegislash-shield");
		api.pokemon("aegislash-shield", true, "aegislash", "shield", "실드폼");
	}

	@Test
	void 두_폴더에_모두_있는_포켓몬을_정한_이름과_id로_넣는다() throws IOException {
		images("charizard", "charizard-mega-x", "charizard-mega-y", "ninetales-alola", "aegislash");

		seeder().seed();

		assertThat(repository.findAll()).extracting(UniteCharacter::getId, UniteCharacter::getDexNo,
				UniteCharacter::getForm, UniteCharacter::getNameKo, UniteCharacter::getSlug)
			.containsExactlyInAnyOrder(
					tuple(600, 6, "base", "리자몽", "charizard"),
					tuple(611, 6, "mega-x", "메가리자몽X", "charizard-mega-x"),
					tuple(612, 6, "mega-y", "메가리자몽Y", "charizard-mega-y"),
					tuple(3801, 38, "alola", "알로라 나인테일", "ninetales-alola"),
					tuple(68100, 681, "base", "킬가르도", "aegislash"));
	}

	@Test
	void 한국어_이름_가나다순으로_정렬한다() throws IOException {
		images("pikachu", "charizard", "ninetales-alola", "charizard-mega-x");

		seeder().seed();

		assertThat(repository.findAllByActiveTrueOrderBySortOrder()).extracting(UniteCharacter::getNameKo)
			.containsExactly("리자몽", "메가리자몽X", "알로라 나인테일", "피카츄");
	}

	@Test
	void 짝이_없는_이미지는_넣지_않는다() throws IOException {
		images("pikachu");
		Files.writeString(imageDir.resolve("full/charizard.webp"), "x");
		Files.writeString(imageDir.resolve("stamp/ninetales-alola.webp"), "x");

		seeder().seed();

		assertThat(repository.findAll()).extracting(UniteCharacter::getSlug).containsExactly("pikachu");
	}

	@Test
	void 다시_실행해도_같은_결과이고_폴더에서_빠진_포켓몬은_끈다() throws IOException {
		images("pikachu", "charizard");
		seeder().seed();
		Files.delete(imageDir.resolve("full/charizard.webp"));
		Files.delete(imageDir.resolve("stamp/charizard.webp"));

		seeder().seed();
		seeder().seed();

		assertThat(repository.findAll()).hasSize(2);
		assertThat(repository.findAllByActiveTrueOrderBySortOrder()).extracting(UniteCharacter::getSlug)
			.containsExactly("pikachu");
		images("charizard");
		seeder().seed();
		assertThat(repository.findAllByActiveTrueOrderBySortOrder()).hasSize(2);
	}

	@Test
	void 이름_규칙이_없는_폼은_추측하지_않고_멈춘다() throws IOException {
		api.species(890, "eternatus", "무한다이노");
		api.pokemon("eternatus-eternamax", false, "eternatus", "eternamax", "무한다이맥스");
		images("eternatus-eternamax");

		assertThatThrownBy(() -> seeder().seed()).hasMessageContaining("eternatus-eternamax");
	}

	@Test
	void 이미지_폴더가_없으면_멈춘다() {
		assertThatThrownBy(() -> seeder().seed()).hasMessageContaining("폴더가 없습니다");
	}

	private UniteCharacterSeeder seeder() {
		return new UniteCharacterSeeder(api, repository, imageDir);
	}

	private void images(String... slugs) throws IOException {
		Files.createDirectories(imageDir.resolve("full"));
		Files.createDirectories(imageDir.resolve("stamp"));
		for (String slug : slugs) {
			Files.write(imageDir.resolve("full/" + slug + ".webp"), "x".getBytes(StandardCharsets.UTF_8));
			Files.write(imageDir.resolve("stamp/" + slug + ".webp"), "x".getBytes(StandardCharsets.UTF_8));
		}
	}

	static final class FakePokeApi implements PokeApi {

		private final Map<String, Object> responses = new HashMap<>();

		void species(int dexNo, String name, String nameKo) {
			species(dexNo, name, nameKo, name);
		}

		void species(int dexNo, String name, String nameKo, String defaultPokemon) {
			Species species = new Species(dexNo, name, List.of(new LocalizedName(nameKo, new NamedResource("ko", null))),
					new NamedResource("generation-i", null),
					List.of(new Variety(true, new NamedResource(defaultPokemon, url("pokemon", defaultPokemon)))));
			responses.put(url("pokemon-species", name), species);
			responses.put("pokemon-species/" + name, species);
		}

		void pokemon(String name, boolean isDefault, String species, String formName, String formNameKo) {
			String formUrl = url("pokemon-form", name);
			UnitePokemon pokemon = new UnitePokemon(name, isDefault,
					new NamedResource(species, url("pokemon-species", species)),
					List.of(new NamedResource(name, formUrl)));
			responses.put(url("pokemon", name), pokemon);
			responses.put(formUrl, new UniteForm(formName, formNameKo == null ? List.of()
					: List.of(new LocalizedName(formNameKo, new NamedResource("ko", null)))));
			// slug 그대로 찾을 수 있는 포켓몬. 기본 모습이 다른 이름인 종(aegislash)은 종으로 찾는다
			if (!name.equals("aegislash-shield")) {
				responses.put("pokemon/" + name, pokemon);
			}
		}

		@Override
		public <T> T get(String pathOrUrl, Class<T> type) {
			Object response = responses.get(pathOrUrl);
			if (response == null) {
				throw HttpClientErrorException.create(HttpStatus.NOT_FOUND, "Not Found", null, null, null);
			}
			return type.cast(response);
		}

		private static String url(String resource, String name) {
			return "https://pokeapi.test/api/v2/" + resource + "/" + name + "/";
		}

	}

}
