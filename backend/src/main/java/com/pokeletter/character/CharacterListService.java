package com.pokeletter.character;

import com.pokeletter.appconfig.AppProperties;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 선택기의 캐릭터 목록 ({@code GET /api/v1/characters}). 시드할 때 말고는 바뀌지 않으므로 앱이 뜬 뒤 처음 한 번만 DB에서 읽고
 * 서버 메모리에 둔다 (#31). 서버가 한 대라 공유 캐시는 두지 않는다.
 *
 * <p>시드로 목록을 바꾸면 앱을 다시 시작해야 반영된다 ({@code deploy/README.md}). 활성 팩은 환경 변수라 바꿀 때 어차피 다시
 * 시작한다.
 *
 * <p>캐시가 있을 때는 트랜잭션을 열지 않는다. {@code @Transactional}이면 캐시를 쓸 때도 요청마다 DB 연결을 잡기 때문에, 읽을
 * 때만 읽기 전용 트랜잭션을 연다.
 */
@Service
public class CharacterListService {

	private final PackCharacterRepository characterRepository;

	private final AppProperties appProperties;

	private final TransactionTemplate readOnlyTransaction;

	private final AtomicReference<CharactersResponse> cache = new AtomicReference<>();

	CharacterListService(PackCharacterRepository characterRepository, AppProperties appProperties,
			PlatformTransactionManager transactionManager) {
		this.characterRepository = characterRepository;
		this.appProperties = appProperties;
		this.readOnlyTransaction = new TransactionTemplate(transactionManager);
		this.readOnlyTransaction.setReadOnly(true);
	}

	/**
	 * 메모리에 있으면 그대로, 없으면 DB에서 읽어 둔다. 재시작 직후 첫 요청이 몰려도 DB는 한 번만 읽도록 처음 읽을 때만 잠근다.
	 * 캐시가 찬 뒤에는 잠그지 않는다.
	 */
	CharactersResponse characters() {
		CharactersResponse cached = cache.get();
		if (cached != null) {
			return cached;
		}
		synchronized (cache) {
			cached = cache.get();
			if (cached == null) {
				cached = readOnlyTransaction.execute(status -> load());
				cache.set(cached);
			}
			return cached;
		}
	}

	/** 테스트가 데이터를 바꾼 뒤 다시 읽게 비운다. 운영에서는 앱 재시작이 같은 일을 한다. */
	public void clearCache() {
		cache.set(null);
	}

	private CharactersResponse load() {
		CharacterPack pack = appProperties.characterPack();
		// 대체 팩은 아직 없다 (#74). 포켓몬이 보이지 않도록 빈 목록을 준다
		List<CharactersResponse.Item> items = pack == CharacterPack.POKEMON
				? characterRepository.findAllByPackAndActiveTrueOrderBySortOrder(pack.id())
					.stream()
					.map(CharactersResponse.Item::from)
					.toList()
				: List.of();
		return new CharactersResponse(pack.id(), items);
	}

}
