# 백엔드 개발 환경 세팅

새로 합류한 백엔드 개발자가 로컬에서 DB를 만들고, 기본 데이터를 넣고, 서버와 테스트를 돌리기까지의 순서다.
저장소 전체 실행 방법(FE 포함)은 [README](../README.md), 협업 규칙은 [AGENTS.md](../AGENTS.md)를 본다.

## 1. 요구사항

| 항목 | 내용 |
|---|---|
| Git | 저장소를 받는다 |
| Docker Desktop | 로컬 DB(MySQL 8.4, `compose.yaml`)와 테스트(Testcontainers)에 필요하다. **켜져 있지 않으면 `./gradlew build`가 실패한다** |
| JDK | **17 이상을 하나 직접 설치한다** (25 권장). `./gradlew`를 실행하는 데 필요하고, 없으면 `no 'java' command could be found` 오류로 끝난다. 컴파일에 쓰는 JDK 25는 없으면 Gradle이 자동으로 내려받는다 |
| Node.js 24, pnpm | 화면까지 함께 띄울 때만 필요하다 (2-6) |
| MySQL | 로컬은 compose의 8.4 LTS. 운영은 8.0.16 이상이어야 한다 (CHECK 제약) |
| 인터넷 | 처음 한 번 Gradle·JDK·라이브러리를 내려받고, 시드가 PokéAPI(`pokeapi.co`)를 호출한다. 몇 분 걸린다 |

macOS에서 JDK를 설치하고 확인하는 예 ([Homebrew](https://brew.sh) 사용):

```bash
brew install --cask temurin@25
java -version   # 17 이상이면 된다
```

이 문서의 명령은 macOS·Linux 셸 기준이다. Windows는 `gradlew.bat`을 쓰고, 나머지 명령은 Git Bash에서 실행한다.

### 따로 받아야 하는 것 (저장소에 없다)

| 자료 | 쓰는 곳 | 없으면 | 받는 곳 |
|---|---|---|---|
| OAuth 키 (구글·카카오, 선택: 네이버) | `backend/.env` | 실제 소셜 로그인이 안 된다. 개발용 로그인(`POST /dev/login`)으로 대신할 수 있다 | 프로젝트 담당자에게 문의 |
| 유나이트 이미지 폴더 (`full/`, `stamp/`) | 시드의 `UNITE_IMAGE_DIR` | 유나이트 포켓몬(`unite_characters`)이 비어 유나이트 작별 트리에 편지를 쓸 수 없다 | **받지 않는다.** 로컬에서는 가짜 폴더를 만들어 쓴다 (2-2). 진짜 이미지는 게임 그래픽이라 저장소에 넣지 않는다 |

비밀 값(키, 비밀번호, 운영 접속 정보)은 저장소·이슈·PR에 적지 않는다.

포켓몬 답장 문구(`reply_texts`)는 따로 받을 필요가 없다. 공통 문구 1행이 `V4` 마이그레이션에 들어 있어 모든 포켓몬이 이 문구로 답장한다. 포켓몬별 고유 문구를 시험하려면 직접 넣는다 (2-2).

## 2. 처음 세팅하기

저장소를 받고 루트에서 시작한다.

```bash
git clone https://github.com/Pevelovers/poke-letter.git
cd poke-letter
```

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
- **`dev` 서버가 떠 있는 동안 포켓몬·볼을 시드했다면 `dev` 서버를 다시 시작한다.** 포켓몬·볼 목록은 서버 메모리에 두고 재시작 전까지 DB를 다시 읽지 않는다 (#314). 재시작하면 로그인 세션이 풀린다. 유나이트 목록은 메모리에 두지 않아 다시 시작하지 않아도 된다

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

IDE에서 실행할 때 (IntelliJ 기준):

- `backend/`를 Gradle 프로젝트로 연다. 프로젝트 SDK는 25를 고른다
- 실행 설정의 Active profiles는 `dev`, **Working directory는 `backend/`**로 둔다. 다른 폴더면 `backend/.env`를 읽지 못한다
- Lombok을 쓰므로 annotation processing을 켠다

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

### 2-5. 쓰기 API 시험과 시험용 편지

로그인이 필요한 `POST`·`DELETE`는 CSRF(위조 요청 방지) 토큰을 `X-XSRF-TOKEN` 헤더로 보내야 한다. 없으면 `403`이다.

- **Swagger UI**: 토큰을 알아서 붙인다. `POST /dev/login`을 먼저 실행한 뒤 다른 API를 "Try it out"으로 호출한다
- **curl**: 로그인 뒤 아무 `GET`을 한 번 부르면 `XSRF-TOKEN` 쿠키를 받는다. 그 값을 헤더에 넣는다

시드에는 편지가 없다. 아래는 테스트 사용자 12명이 피카츄(도감 번호 25)에게 한 통씩 보내는 예다 (편지 12통 = 트리 2쪽). `dev` 서버가 떠 있어야 한다.

```bash
send_letter() {   # $1 사용자 ID (닉네임으로도 쓴다, 1~10자), $2 도감 번호
  jar="/tmp/pokeletter-$1.txt"
  curl -s -c "$jar" -X POST "http://localhost:8080/dev/login?provider=KAKAO&id=$1"
  curl -s -b "$jar" -c "$jar" -o /dev/null http://localhost:8080/api/v1/me
  token=$(awk '$6=="XSRF-TOKEN"{print $7}' "$jar")
  # 닉네임 정하기(트리 만들기). 이미 있으면 409가 나오고 그대로 진행한다
  curl -s -o /dev/null -b "$jar" -c "$jar" -H "X-XSRF-TOKEN: $token" -H 'Content-Type: application/json' \
    -d "{\"nickname\":\"$1\"}" http://localhost:8080/api/v1/trees
  curl -s -o /dev/null -w "$1 -> %{http_code}\n" -b "$jar" -c "$jar" -H "X-XSRF-TOKEN: $token" -H 'Content-Type: application/json' \
    -d "{\"requestId\":\"$(uuidgen)\",\"content\":\"메리 크리스마스!\",\"ballId\":1,\"allowMasking\":false}" \
    "http://localhost:8080/api/v1/pokemon-trees/$2/letters"
}

for i in 1 2 3 4 5 6 7 8 9 10 11 12; do send_letter "tester$i" 25; done   # 모두 201이면 성공
```

- 한 사용자는 3시간 구간마다 3통, 같은 포켓몬에게는 1통만 보낸다. 다시 돌리면 `409`가 나오니 사용자 ID를 바꾼다
- 랜딩 인기 트리와 인기 포켓몬 순위는 구간마다 한 번만 세어 서버 메모리에 둔다. 새로 넣은 편지를 바로 보려면 서버를 다시 시작한다
- 공개 후 화면은 `REVEAL_AT`을 지난 시각으로 두고 서버를 켠다 (3장)

### 2-6. 화면(FE)과 함께 띄우기

`dev` 서버를 켜 둔 채 다른 터미널에서, 저장소 루트 기준으로:

```bash
cd frontend
corepack enable                          # pnpm 사용 설정 (처음 한 번)
pnpm install
echo 'VITE_API_MOCK=false' > .env.local  # 처음 한 번. 없으면 백엔드를 부르지 않는 목(가짜 데이터) 모드로 뜬다
pnpm dev                                 # http://localhost:5173  (/api 요청은 8080으로 넘긴다)
```

**브라우저에서 로그인하기.** 화면의 소셜 로그인 버튼은 로컬에서 동작하지 않는다. 개발 서버가 `/api`만 백엔드로 넘기기 때문이다. 8080에서 로그인하면 `localhost` 쿠키를 5173이 함께 쓴다.

| 방법 | 순서 |
|---|---|
| 개발용 로그인 (키 없이) | http://localhost:8080/swagger-ui.html 에서 `POST /dev/login`을 실행 → http://localhost:5173/me 를 연다 |
| 실제 소셜 로그인 (키 필요) | http://localhost:8080/oauth2/authorization/kakao (또는 `google`)를 연다 → 로그인 뒤 http://localhost:5173/me 를 연다 |

### 2-7. DB를 처음부터 다시 만들기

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
- **`main`에 병합하면 운영에 배포된다.** CI가 통과하면 GitHub Actions가 자동으로 배포하고, 마이그레이션도 운영 DB에 적용된다. 2026-12-23부터는 자동 배포를 멈춘다 (`deploy/README.md`)

## 6. 최근 변경사항 (2026-12-16 기준)

| 변경 | 내용 | 관련 |
|---|---|---|
| 편지 구간 3시간 | 공용 편지 한도(1인 3통, 같은 포켓몬 1통)와 랜딩 인기 트리가 KST 0·3·6·9·12·15·18·21시에 시작하는 3시간 구간을 쓴다 (`LetterWindow`) | #272, POL-PUB-05, POL-LND-01 |
| 인기 포켓몬 API | `GET /api/v1/pokemon-trees/popular`: 랜딩과 같은 집계로 1·1·2·3위 방식 3위까지, 많아야 5개. 화면도 이 API를 쓴다 | #271, #286, #287, POL-PUB-13 |
| 공유 링크 미리보기 | `/t/{treeId}`가 FE `index.html`의 기본 메타 태그를 트리별 태그로 바꾼다. 설명은 서비스 이름과 부제만 | #269, #275 |
| 피카츄 그림 | 피카츄는 암컷 그림으로 시드한다 (이로치 포함) | #264 |
