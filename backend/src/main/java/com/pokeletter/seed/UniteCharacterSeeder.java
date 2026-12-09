package com.pokeletter.seed;

import com.pokeletter.seed.PokeApiModels.LocalizedName;
import com.pokeletter.seed.PokeApiModels.Species;
import com.pokeletter.seed.PokeApiModels.UniteForm;
import com.pokeletter.seed.PokeApiModels.UnitePokemon;
import com.pokeletter.seed.PokeApiModels.Variety;
import com.pokeletter.unite.UniteCharacter;
import com.pokeletter.unite.UniteCharacterRepository;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Collator;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.client.HttpClientErrorException;

/**
 * 유나이트 포켓몬 목록 시드 (#118, TD-20~22). 운영자가 모은 이미지 폴더의 파일 이름(slug)이 곧 목록이다.
 *
 * <ul>
 * <li>{@code full/}과 {@code stamp/}에 둘 다 있는 {@code {slug}.webp}만 넣는다. 짝이 없으면 알려 주고 뺀다
 * <li>도감 번호와 한국어 이름은 PokéAPI에서 얻는다. 저장소에 목록 파일을 두지 않는다 (POL-IP-04)
 * <li>이름 (2026-12-10 사람이 정함): 기본 모습은 종 이름(모습이 여러 개인 포켓몬도 종 이름만), 리전폼은 "알로라 나인테일"처럼
 * 지역 이름을 붙이고, 메가진화는 PokéAPI 폼 이름("메가리자몽X")을 쓴다
 * <li>정렬: 한국어 이름 가나다순
 * <li>id = 도감 번호 × 100 + 폼 번호. 폼 번호는 기본 0, 알로라 1, 가라르 2(개인 트리와 같음), 메가 10, 메가X 11, 메가Y 12
 * <li>다시 실행해도 같은 결과다. 폴더에서 빠진 포켓몬은 지우지 않고 끈다 (편지가 참조)
 * <li>모르는 폼이 나오면 추측하지 않고 시드를 멈춘다. 이름을 사람이 정한 뒤 규칙을 더한다
 * </ul>
 */
@Slf4j
class UniteCharacterSeeder {

	private static final Pattern SLUG = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");

	private static final String SUFFIX = ".webp";

	/** 폼 코드 → 폼 번호. 기본·리전폼 번호는 개인 트리 시드({@link RegionalForm})와 같다. */
	private static final Map<String, Integer> FORM_NUMBERS = Map.of("base", 0, "alola", 1, "galar", 2, "mega", 10,
			"mega-x", 11, "mega-y", 12);

	private static final Map<String, String> REGION_PREFIX = Map.of("alola", "알로라 ", "galar", "가라르 ");

	private final PokeApi pokeApi;

	private final UniteCharacterRepository repository;

	private final Path imageDir;

	UniteCharacterSeeder(PokeApi pokeApi, UniteCharacterRepository repository, Path imageDir) {
		this.pokeApi = pokeApi;
		this.repository = repository;
		this.imageDir = imageDir;
	}

	int seed() {
		List<String> slugs = pairedSlugs();
		List<Entry> entries = new ArrayList<>();
		for (String slug : slugs) {
			entries.add(resolve(slug));
		}
		Collator collator = Collator.getInstance(Locale.KOREAN);
		entries.sort(Comparator.comparing(Entry::nameKo, collator).thenComparing(Entry::slug));
		List<UniteCharacter> characters = new ArrayList<>();
		for (int i = 0; i < entries.size(); i++) {
			Entry entry = entries.get(i);
			int id = entry.dexNo() * 100 + FORM_NUMBERS.get(entry.form());
			characters.add(new UniteCharacter(id, entry.dexNo(), entry.form(), entry.nameKo(), entry.slug(), i + 1));
		}
		repository.saveAll(characters);
		int deactivated = characters.isEmpty() ? 0
				: repository.deactivateAllExcept(characters.stream().map(UniteCharacter::getId).toList());
		log.info("유나이트 포켓몬 {}종을 시드했습니다 (폴더에서 빠져 끈 포켓몬 {}종)", characters.size(), deactivated);
		return characters.size();
	}

	/** 두 폴더에 모두 있는 slug. 짝이 없거나 이름 규칙에 맞지 않으면 알려 주고 뺀다. */
	List<String> pairedSlugs() {
		Set<String> full = slugsIn("full");
		Set<String> stamp = slugsIn("stamp");
		List<String> paired = new ArrayList<>();
		for (String slug : new TreeSet<>(full)) {
			if (!stamp.contains(slug)) {
				log.warn("우표(stamp) 이미지가 없어 넣지 않습니다: {}", slug);
			}
			else if (!SLUG.matcher(slug).matches()) {
				log.warn("파일 이름이 규칙(소문자·숫자·'-')에 맞지 않아 넣지 않습니다: {}", slug);
			}
			else {
				paired.add(slug);
			}
		}
		for (String slug : new TreeSet<>(stamp)) {
			if (!full.contains(slug)) {
				log.warn("전신(full) 이미지가 없어 넣지 않습니다: {}", slug);
			}
		}
		return paired;
	}

	private Set<String> slugsIn(String folder) {
		Path dir = imageDir.resolve(folder);
		if (!Files.isDirectory(dir)) {
			throw new IllegalStateException("유나이트 이미지 폴더가 없습니다: " + dir);
		}
		try (Stream<Path> files = Files.list(dir)) {
			Set<String> slugs = new TreeSet<>();
			files.map(path -> path.getFileName().toString())
				.filter(name -> name.endsWith(SUFFIX))
				.forEach(name -> slugs.add(name.substring(0, name.length() - SUFFIX.length())));
			return slugs;
		}
		catch (IOException ex) {
			throw new UncheckedIOException(ex);
		}
	}

	/**
	 * slug를 PokéAPI 포켓몬으로 찾는다. {@code pokemon/{slug}}가 없으면(예: {@code aegislash}) 같은 이름의 종에서 기본
	 * 모습을 쓴다.
	 */
	private Entry resolve(String slug) {
		UnitePokemon pokemon = findPokemon(slug).orElseGet(() -> {
			Species species = pokeApi.get("pokemon-species/" + slug, Species.class);
			Variety variety = species.varieties()
				.stream()
				.filter(Variety::isDefault)
				.findFirst()
				.orElseThrow(() -> new IllegalStateException("기본 모습이 없는 종: " + slug));
			return pokeApi.get(variety.pokemon().url(), UnitePokemon.class);
		});
		Species species = pokeApi.get(pokemon.species().url(), Species.class);
		String speciesKo = CharacterSeeder.koreanName(species.names())
			.orElseThrow(() -> new IllegalStateException("한국어 이름이 없습니다: " + slug));
		if (pokemon.isDefault()) {
			return new Entry(slug, species.id(), "base", speciesKo);
		}
		UniteForm form = pokeApi.get(pokemon.forms().get(0).url(), UniteForm.class);
		String code = form.formName();
		if (REGION_PREFIX.containsKey(code)) {
			return new Entry(slug, species.id(), code, REGION_PREFIX.get(code) + speciesKo);
		}
		if (FORM_NUMBERS.containsKey(code)) {
			String formKo = koreanName(form.formNames())
				.orElseThrow(() -> new IllegalStateException("메가진화 한국어 이름이 없습니다: " + slug));
			return new Entry(slug, species.id(), code, formKo);
		}
		throw new IllegalStateException(
				"이름 규칙이 정해지지 않은 폼입니다. 사람에게 이름과 폼 번호를 확인한 뒤 시드 규칙을 더하세요: " + slug + " (" + code + ")");
	}

	private Optional<UnitePokemon> findPokemon(String slug) {
		try {
			return Optional.of(pokeApi.get("pokemon/" + slug, UnitePokemon.class));
		}
		catch (HttpClientErrorException.NotFound ex) {
			return Optional.empty();
		}
	}

	private static Optional<String> koreanName(List<LocalizedName> names) {
		return names == null ? Optional.empty() : CharacterSeeder.koreanName(names);
	}

	private record Entry(String slug, int dexNo, String form, String nameKo) {
	}

}
