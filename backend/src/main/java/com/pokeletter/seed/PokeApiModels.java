package com.pokeletter.seed;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/** 시드에 필요한 PokéAPI 응답 필드만 담는다. 나머지 필드는 무시한다. */
final class PokeApiModels {

	private PokeApiModels() {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record NamedResource(String name, String url) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record ResourceList(List<NamedResource> results) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record LocalizedName(String name, NamedResource language) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record Variety(@JsonProperty("is_default") boolean isDefault, NamedResource pokemon) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record Species(int id, String name, List<LocalizedName> names, NamedResource generation,
			List<Variety> varieties) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record PokemonType(int slot, NamedResource type) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record Sprites(@JsonProperty("front_default") String frontDefault,
			@JsonProperty("front_female") String frontFemale) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record Pokemon(int id, String name, List<PokemonType> types, Sprites sprites, List<NamedResource> forms) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record PokemonForm(@JsonProperty("version_group") NamedResource versionGroup) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record VersionGroup(NamedResource generation) {
	}

	/** 유나이트 시드용 포켓몬. 기본 모습인지와 종을 본다. */
	@JsonIgnoreProperties(ignoreUnknown = true)
	record UnitePokemon(String name, @JsonProperty("is_default") boolean isDefault, NamedResource species,
			List<NamedResource> forms) {
	}

	/** 유나이트 시드용 폼. 메가진화 이름(예: 메가리자몽X)을 {@code form_names}에서 얻는다. */
	@JsonIgnoreProperties(ignoreUnknown = true)
	record UniteForm(@JsonProperty("form_name") String formName,
			@JsonProperty("form_names") List<LocalizedName> formNames) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record ItemPocket(List<NamedResource> categories) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record ItemCategory(List<NamedResource> items) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record ItemSprites(@JsonProperty("default") String defaultSprite) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record Item(int id, String name, List<LocalizedName> names, ItemSprites sprites) {
	}

}
