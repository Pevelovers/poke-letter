package com.pokeletter.character;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.global.config.ListCache;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "캐릭터", description = "선택기에서 쓰는 캐릭터·볼 목록")
@RestController
@RequestMapping("/api/v1/characters")
class CharacterController {

	private final PackCharacterRepository characterRepository;

	private final AppProperties appProperties;

	CharacterController(PackCharacterRepository characterRepository, AppProperties appProperties) {
		this.characterRepository = characterRepository;
		this.appProperties = appProperties;
	}

	@Operation(summary = "캐릭터 목록",
			description = "활성 팩의 선택 가능한 캐릭터 전체. 선택기에서 한 번 받아 FE에서 검색·필터한다. 로그인 없이 부를 수 있다. "
					+ "Cache-Control: public, max-age=86400과 ETag를 붙인다. 대체 팩(ornament)은 아직 빈 목록이다 (#74)")
	@ApiResponse(responseCode = "200", description = "성공")
	@ApiResponse(responseCode = "304", description = "If-None-Match의 ETag와 같음")
	@GetMapping
	@Transactional(readOnly = true)
	ResponseEntity<CharactersResponse> characters() {
		CharacterPack pack = appProperties.characterPack();
		// 대체 팩은 아직 없다 (#74). 포켓몬이 보이지 않도록 빈 목록을 준다
		List<CharactersResponse.Item> items = pack == CharacterPack.POKEMON
				? characterRepository.findAllByPackAndActiveTrueOrderBySortOrder(pack.id())
					.stream()
					.map(CharactersResponse.Item::from)
					.toList()
				: List.of();
		return ResponseEntity.ok().cacheControl(ListCache.CONTROL).body(new CharactersResponse(pack.id(), items));
	}

}
