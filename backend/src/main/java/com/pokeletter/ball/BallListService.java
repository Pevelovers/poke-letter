package com.pokeletter.ball;

import com.pokeletter.appconfig.AppProperties;
import com.pokeletter.character.CharacterPack;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 장식용 볼 목록 ({@code GET /api/v1/balls}). 캐릭터 목록({@code CharacterListService})과 같이 처음 한 번만 DB에서 읽고 서버
 * 메모리에 둔다 (#31). 시드로 목록을 바꾸면 앱을 다시 시작해야 반영된다.
 */
@Service
public class BallListService {

	private final BallRepository ballRepository;

	private final AppProperties appProperties;

	private final TransactionTemplate readOnlyTransaction;

	private final AtomicReference<BallsResponse> cache = new AtomicReference<>();

	BallListService(BallRepository ballRepository, AppProperties appProperties,
			PlatformTransactionManager transactionManager) {
		this.ballRepository = ballRepository;
		this.appProperties = appProperties;
		this.readOnlyTransaction = new TransactionTemplate(transactionManager);
		this.readOnlyTransaction.setReadOnly(true);
	}

	/**
	 * 메모리에 있으면 그대로, 없으면 DB에서 읽어 둔다. 재시작 직후 첫 요청이 몰려도 DB는 한 번만 읽도록 처음 읽을 때만 잠근다.
	 * 캐시가 찬 뒤에는 잠그지 않는다.
	 */
	public BallsResponse balls() {
		BallsResponse cached = cache.get();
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

	private BallsResponse load() {
		CharacterPack pack = appProperties.characterPack();
		// 볼도 공식 디자인이라 대체 팩에서는 크리스마스 볼로 바꿔야 한다 (POL-IP-02). 아직 없으므로 빈 목록 (#74)
		List<BallsResponse.Item> items = pack == CharacterPack.POKEMON
				? ballRepository.findAllByActiveTrueOrderBySortOrder().stream().map(BallsResponse.Item::from).toList()
				: List.of();
		return new BallsResponse(pack.id(), items);
	}

}
