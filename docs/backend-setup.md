# 백엔드 개발 환경 세팅

새로 합류한 백엔드 개발자가 로컬에서 DB를 만들고, 기본 데이터를 넣고, 서버와 테스트를 돌리기까지의 순서다.
저장소 전체 실행 방법(FE 포함)은 [README](../README.md), 협업 규칙은 [AGENTS.md](../AGENTS.md)를 본다.

## 1. 요구사항

| 항목 | 내용 |
|---|---|
| Docker Desktop | 로컬 DB(MySQL 8.4, `compose.yaml`)와 테스트(Testcontainers)에 필요하다. **켜져 있지 않으면 `./gradlew build`가 실패한다** |
| JDK 25 | 설치하지 않아도 된다. Gradle이 자동으로 내려받는다 |
| MySQL | 로컬은 compose의 8.4 LTS. 운영은 8.0.16 이상이어야 한다 (CHECK 제약) |
| 인터넷 | 시드가 PokéAPI(`pokeapi.co`)를 호출한다. 처음 한 번 몇 분 걸린다 |

### 따로 받아야 하는 것 (저장소에 없다)

| 자료 | 쓰는 곳 | 없으면 | 받는 곳 |
|---|---|---|---|
| OAuth 키 (구글·카카오, 선택: 네이버) | `backend/.env` | 실제 소셜 로그인이 안 된다. 개발용 로그인(`POST /dev/login`)으로 대신할 수 있다 | 프로젝트 담당자에게 문의 |
| 유나이트 이미지 폴더 (`full/`, `stamp/`) | 시드의 `UNITE_IMAGE_DIR` | 유나이트 포켓몬(`unite_characters`)이 비어 유나이트 작별 트리에 편지를 쓸 수 없다 | **받지 않는다.** 로컬에서는 가짜 폴더를 만들어 쓴다 (2-2). 진짜 이미지는 게임 그래픽이라 저장소에 넣지 않는다 |

비밀 값(키, 비밀번호, 운영 접속 정보)은 저장소·이슈·PR에 적지 않는다.

포켓몬 답장 문구(`reply_texts`)는 따로 받을 필요가 없다. 공통 문구 1행이 `V4` 마이그레이션에 들어 있어 모든 포켓몬이 이 문구로 답장한다. 포켓몬별 고유 문구를 시험하려면 직접 넣는다 (2-2).

## 2. 처음 세팅하기

저장소 루트에서 시작한다.

### 2-1. DB 띄우기

```bash
docker compose up -d
```

- MySQL 8.4가 호스트 포트 **3307**에 뜬다 (다른 MySQL과 겹치지 않게). 바꾸려면 `MYSQL_PORT=3308 docker compose up -d`
- DB `pokeletter`, 계정 `pokeletter` / `pokeletter` (로컬 전용 값)
- 시간대는 KST(`+09:00`)다. DB·JVM·서버 모두 KST로 저장한다 (TD-13)
- 볼륨을 처음 만들 때 읽기 전용 계정 `pokeletter_ro`도 만든다 (`docker/mysql-init/`). Claude Code의 `mysql` MCP가 쓴다

### 2-2. 스키마와 기본 데이터 넣기 (시드)

```bash
cd backend
./gradlew bootRun --args='--spring.profiles.active=seed'
```

- 앱이 뜰 때 **Flyway가 `V1`~`V5` 마이그레이션을 적용**해 테이블을 만든다. 직접 `CREATE TABLE`을 하지 않는다 (`ddl-auto: validate`라 스키마가 코드와 다르면 앱이 시작되지 않는다)
- 이어서 `seed` 프로필이 PokéAPI에서 데이터를 받아 넣고 끝난다. 웹 서버는 뜨지 않는다
  - `characters`: 개인 트리 포켓몬 (기본 종, 리전폼)
  - `balls`: 볼
  - `unite_characters`: 유나이트 포켓몬. **`UNITE_IMAGE_DIR`가 없으면 건너뛴다** (경고 로그만 남는다). 아래 가짜 폴더로 넣는다
- 공통 답장 문구 1행은 `V4` 마이그레이션이 넣는다
- 다시 실행해도 결과가 같다 (idempotent). 일부만 다시 넣으려면 `SEED_TARGETS`를 쓴다
- 처음 실행은 4분쯤 걸린다 (PokéAPI 요청 간격 50ms)
- **알려진 문제 (#160): "시드 완료" 로그가 나온 뒤에도 프로세스가 끝나지 않는다.** 데이터는 저장된 상태이니 `Ctrl+C`로 끝낸다

```bash
# 가짜 유나이트 이미지 폴더 만들기 (빈 파일 8종). 이름은 PokéAPI 포켓몬 이름(소문자·숫자·'-')
mkdir -p /tmp/pokeletter-unite-mock/full /tmp/pokeletter-unite-mock/stamp
for slug in pikachu absol garchomp lucario snorlax charizard greninja gengar; do
  touch /tmp/pokeletter-unite-mock/full/$slug.webp /tmp/pokeletter-unite-mock/stamp/$slug.webp
done

# 유나이트만 넣기 (포켓몬·볼을 이미 넣었다면)
UNITE_IMAGE_DIR=/tmp/pokeletter-unite-mock SEED_TARGETS=unite ./gradlew bootRun --args='--spring.profiles.active=seed'
```

- 유나이트 시드는 이미지 폴더의 **파일 이름만** 읽어 목록을 만든다 (예: `pikachu.webp` → 피카츄). 가짜 폴더는 빈 파일이라 화면에 유나이트 그림은 뜨지 않지만, 목록 API와 편지 쓰기는 진짜와 똑같이 동작한다
- 다른 포켓몬이 필요하면 `for` 목록에 PokéAPI 이름을 더하고 다시 실행한다. 시드는 다시 실행해도 결과가 같다

포켓몬별 고유 답장을 시험하려면 (선택):

```bash
docker compose exec mysql mysql -upokeletter -ppokeletter pokeletter \
  -e "INSERT INTO reply_texts (dex_no, text) VALUES (25, '{nickname}, 피카피카! — {pokemon}');"
```

### 2-3. 서버 실행

```bash
cd backend
cp .env.example .env   # 처음 한 번. 받은 OAuth 키를 채운다 (빈 값으로 두지 말고 줄을 주석으로 둔다)
./gradlew bootRun --args='--spring.profiles.active=dev'
```

- `dev` 프로필: `backend/.env`를 읽고, 세션 쿠키의 `Secure`를 끄고, Swagger UI와 **개발용 로그인**을 켠다. 운영에서는 쓰지 않는다
- OAuth 키가 없어도 앱은 뜬다 (자리표시 값 `local-placeholder`). 실제 소셜 로그인만 안 된다
- 개인 설정은 커밋되지 않는 `application-local.yml`에 두고 `--spring.profiles.active=dev,local`로 켠다

개발용 로그인 (OAuth 없이 테스트 사용자로 로그인):

```bash
curl -i -c cookies.txt -X POST 'http://localhost:8080/dev/login?provider=KAKAO&id=dev-user'
curl -b cookies.txt http://localhost:8080/api/v1/me
```

### 2-4. 세팅 확인

| 확인 | 기대 결과 |
|---|---|
| `curl http://localhost:8080/actuator/health` | `"status":"UP"`이 들어 있다 |
| `curl -s http://localhost:8080/api/v1/characters \| head -c 200` | 포켓몬 목록 JSON |
| Swagger UI http://localhost:8080/swagger-ui.html | API 목록이 보인다 |
| DB 행 수 (아래) | `characters` 1,082행, `balls` 38행, `reply_texts` 1행 이상, `flyway_schema_history` V1~V5 (2026-12-16 기준). 가짜 유나이트 폴더로 시드했다면 `unite_characters` 8행 (없이 시드했다면 0행) |
| 개발용 로그인 후 `GET /api/v1/me` | `{"provider":"kakao","nickname":null,"tree":null,...}` |

```bash
docker compose exec mysql mysql -upokeletter -ppokeletter pokeletter \
  -e "SELECT COUNT(*) FROM characters; SELECT COUNT(*) FROM balls; SELECT COUNT(*) FROM unite_characters; SELECT version, description FROM flyway_schema_history;"
```

### 2-5. DB를 처음부터 다시 만들기

**로컬 데이터가 모두 지워진다.**

```bash
docker compose down -v   # 컨테이너와 볼륨(mysql-data) 삭제
docker compose up -d
cd backend && ./gradlew bootRun --args='--spring.profiles.active=seed'
```

## 3. 환경 변수

로컬에서는 기본값 그대로 쓰면 된다. 운영 값은 배포 환경에서 주입한다 (`deploy/README.md`).

| 변수 | 기본값 | 설명 | 로컬에서 |
|---|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3307/pokeletter` | DB 주소 | compose 포트를 바꿨을 때만 |
| `DB_USERNAME` / `DB_PASSWORD` | `pokeletter` / `pokeletter` | DB 계정 | 그대로 |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | `local-placeholder` | 구글 OAuth | 소셜 로그인을 볼 때 `backend/.env`에 |
| `KAKAO_CLIENT_ID` / `KAKAO_CLIENT_SECRET` | `local-placeholder` | 카카오 OAuth (REST API 키) | 위와 같음 |
| `NAVER_CLIENT_ID` / `NAVER_CLIENT_SECRET` | `local-placeholder` | 네이버 OAuth | 위와 같음 |
| `LOGIN_PROVIDERS` | `google,kakao` | 켜진 로그인 제공자 | 네이버를 켤 때 `google,kakao,naver` |
| `SESSION_COOKIE_SECURE` | `true` | 세션 쿠키 `Secure` | `dev` 프로필이 끈다 |
| `REVEAL_AT` | `2026-12-25T00:00:00+09:00` | 편지 일괄 공개 시각 | 공개 후 화면을 시험할 때만 |
| `LETTERS_CLOSE_AT` | `2027-01-31T00:00:00+09:00` | 개인·포켓몬 트리 읽기 전용 시각 | 시험할 때만 |
| `UNITE_CLOSE_AT` | `2027-03-23T09:00:00+09:00` | 유나이트 편지 접수 마감 | 시험할 때만 |
| `CHARACTER_PACK` | `pokemon` | 캐릭터 팩 (`pokemon` / `ornament`) | 그대로 |
| `NOTICE` | (비어 있음) | 공지 배너 문구 | 그대로 |
| `FE_INDEX_URL` | `http://web:8081/index.html` | 공유 링크 미리보기용 FE `index.html` 주소 | 로컬은 받지 못하면 기본 HTML을 쓴다 |
| `LOGIN_SUCCESS_URL` / `LOGIN_FAILURE_URL` | `/me` / `/?loginError=true` | 로그인 후 이동 경로 | `dev` 프로필은 성공 시 `/api/v1/me` |

시드 전용:

| 변수 | 기본값 | 설명 |
|---|---|---|
| `SEED_TARGETS` | `pokemon,balls,unite` | 넣을 데이터 (쉼표로 구분) |
| `UNITE_IMAGE_DIR` | (비어 있음) | 유나이트 이미지 폴더. `full/`과 `stamp/`에 같은 이름의 `{slug}.webp`가 있어야 한다. 비우면 유나이트 시드를 건너뛴다. 로컬은 가짜 폴더를 만든다 (2-2) |

## 4. 테스트

```bash
cd backend
./gradlew build          # 컴파일 + 테스트 (커밋 전 필수, AGENTS.md)
TZ=UTC ./gradlew test    # CI는 UTC JVM에서도 돌린다. 시간이 걸린 기능을 바꿨다면 함께 확인한다
```

- 테스트는 Testcontainers로 **MySQL 컨테이너를 따로 띄운다**. 로컬 DB(3307)는 쓰지 않지만 Docker는 켜져 있어야 한다
- 시간이 걸린 테스트는 가짜 `Clock`을 쓰고, DB 시각은 KST 문자열로 넣는다 (예: `LandingApiTests`)
- `bootRun`(dev)을 띄워 둔 채 같은 폴더에서 빌드하면 devtools가 오래된 코드를 다시 읽을 수 있다. 수동 확인 중이면 서버를 끄거나 다른 worktree에서 빌드한다

## 5. 작업 규칙 요약

- 스키마는 Flyway 마이그레이션(`src/main/resources/db/migration/V<번호>__<설명>.sql`)으로만 바꾼다. **`main`에 병합된 마이그레이션은 고치지 않고 새 버전을 추가한다**
- API를 바꾸면 컨트롤러에 springdoc 어노테이션을 남긴다. FE는 이 명세로 타입을 만든다 (`pnpm api:generate`)
- API 계약의 단일 출처는 [`docs/api/api-spec.md`](api/api-spec.md), 정책은 [`docs/product/policies.md`](product/policies.md)다. 새 API·변경은 `[api]` 이슈로 계약부터 정한다
- 커밋·브랜치·PR 규칙은 [AGENTS.md](../AGENTS.md)

## 6. 최근 변경사항 (2026-12-16 기준)

| 변경 | 내용 | 관련 |
|---|---|---|
| 편지 구간 3시간 | 공용 편지 한도(1인 3통, 같은 포켓몬 1통)와 랜딩 인기 트리가 KST 0·3·6·9·12·15·18·21시에 시작하는 3시간 구간을 쓴다 (`LetterWindow`) | #272, POL-PUB-05, POL-LND-01 |
| 인기 포켓몬 API (병합 대기) | `GET /api/v1/pokemon-trees/popular`: 랜딩과 같은 집계로 1·1·2·3위 방식 3위까지, 많아야 5개. 계약 확정, PR #293 검토 중 | #271, #286, POL-PUB-13 |
| 공유 링크 미리보기 | `/t/{treeId}`가 FE `index.html`의 기본 메타 태그를 트리별 태그로 바꾼다. 설명은 서비스 이름과 부제만 | #269, #275 |
| 피카츄 그림 | 피카츄는 암컷 그림으로 시드한다 (이로치 포함) | #264 |
