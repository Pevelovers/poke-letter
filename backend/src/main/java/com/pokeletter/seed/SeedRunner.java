package com.pokeletter.seed;

import com.pokeletter.ball.BallRepository;
import com.pokeletter.character.PackCharacterRepository;
import com.pokeletter.unite.UniteCharacterRepository;
import java.nio.file.Path;
import java.util.Set;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * {@code seed} 프로필로 실행하면 시드 데이터를 DB에 넣고 끝난다. 웹 서버는 뜨지 않는다.
 *
 * <ul>
 * <li>{@code pokemon}: PokéAPI → {@code characters} (개인 트리 포켓몬)
 * <li>{@code balls}: PokéAPI → {@code balls}
 * <li>{@code unite}: 유나이트 이미지 폴더({@code UNITE_IMAGE_DIR})의 파일 이름 + PokéAPI → {@code unite_characters}
 * (#118). 폴더를 정하지 않으면 건너뛴다
 * </ul>
 *
 * <pre>
 * # 로컬 (compose DB)
 * ./gradlew bootRun --args='--spring.profiles.active=seed'
 * # 유나이트만 다시 넣기
 * UNITE_IMAGE_DIR=~/Documents/pokeletter-unite-images SEED_TARGETS=unite ./gradlew bootRun --args='--spring.profiles.active=seed'
 * # 배포 환경 (DB_URL 등 환경 변수 필요)
 * java -jar backend.jar --spring.profiles.active=seed
 * </pre>
 *
 * 다시 실행해도 같은 결과다 (idempotent).
 */
@Slf4j
@Component
@Profile("seed")
class SeedRunner implements ApplicationRunner {

	private final CharacterSeeder characterSeeder;

	private final BallSeeder ballSeeder;

	private final PokeApi pokeApi;

	private final UniteCharacterRepository uniteCharacterRepository;

	private final Set<String> targets;

	private final String uniteImageDir;

	SeedRunner(PokeApi pokeApi, PackCharacterRepository characterRepository, BallRepository ballRepository,
			UniteCharacterRepository uniteCharacterRepository,
			@Value("${pokeletter.seed.targets:pokemon,balls,unite}") Set<String> targets,
			@Value("${pokeletter.seed.unite-image-dir:}") String uniteImageDir) {
		this.characterSeeder = new CharacterSeeder(pokeApi, characterRepository);
		this.ballSeeder = new BallSeeder(pokeApi, ballRepository);
		this.pokeApi = pokeApi;
		this.uniteCharacterRepository = uniteCharacterRepository;
		this.targets = targets;
		this.uniteImageDir = uniteImageDir;
	}

	@Override
	public void run(ApplicationArguments args) {
		log.info("시드를 시작합니다 ({}). PokéAPI에 많이 요청하므로 몇 분 걸립니다", targets);
		if (targets.contains("pokemon")) {
			log.info("포켓몬 {}종을 넣었습니다", characterSeeder.seed());
		}
		if (targets.contains("balls")) {
			log.info("볼 {}종을 넣었습니다", ballSeeder.seed());
		}
		if (targets.contains("unite")) {
			if (uniteImageDir.isBlank()) {
				log.warn("UNITE_IMAGE_DIR이 없어 유나이트 포켓몬 시드를 건너뜁니다");
			}
			else {
				int unite = new UniteCharacterSeeder(pokeApi, uniteCharacterRepository, Path.of(uniteImageDir)).seed();
				log.info("유나이트 포켓몬 {}종을 넣었습니다", unite);
			}
		}
		log.info("시드 완료");
	}

}
