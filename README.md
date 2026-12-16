# poke-letter

React + Spring Boot 모노레포입니다. 협업 규칙은 [AGENTS.md](AGENTS.md)를 따릅니다.

## 기술 스택

| 영역 | 스택 |
|---|---|
| Frontend | Vite 8, React 19 (+ React Compiler), TypeScript 7, TanStack Router/Query, Zustand, React Hook Form + Zod, Tailwind CSS v4 + shadcn/ui, Vitest, Playwright, oxlint, Prettier |
| Backend | Java 25, Spring Boot 4.1, Spring Security 7, Spring Data JPA, Flyway, springdoc-openapi, Testcontainers |
| Infra | MySQL 8.4 (로컬 Docker Compose, 운영은 8.0.16 이상), GitHub Actions |

## 사전 준비

- **Node.js 24** (`.nvmrc`) — `nvm use` 또는 `fnm use`
- **pnpm** — `corepack enable` (버전은 `frontend/package.json`의 `packageManager`로 고정)
- **JDK** — 없어도 됩니다. Gradle이 JDK 25를 자동으로 내려받습니다
- **Docker Desktop** — 로컬 DB와 백엔드 테스트(Testcontainers)에 필요합니다

## 실행

> **백엔드 개발자는 [백엔드 개발 환경 세팅](docs/backend-setup.md)을 먼저 본다.** 요구사항, 따로 받아야 하는 자료, 시드(포켓몬·볼·유나이트 기본 데이터) 넣는 법, 환경 변수, 테스트 조건이 있다.

```bash
# 1. 로컬 DB: MySQL 8.4 (호스트 포트 3307)
docker compose up -d

# 2. 백엔드 → http://localhost:8080
cd backend
./gradlew bootRun --args='--spring.profiles.active=seed'  # 처음 한 번: 스키마 + 기본 데이터 (docs/backend-setup.md)
cp .env.example .env   # 처음 한 번. OAuth 키를 채운다 (.env는 커밋되지 않음)
./gradlew bootRun --args='--spring.profiles.active=dev'   # Windows: gradlew.bat bootRun --args=...

# 3. 프론트엔드 → http://localhost:5173  (/api 요청은 8080으로 프록시)
cd frontend
pnpm install
pnpm dev
```

- API 문서(Swagger UI): http://localhost:8080/swagger-ui.html
- 헬스 체크: http://localhost:8080/actuator/health
- `dev` 프로필은 `backend/.env`를 읽고, 세션 쿠키의 `Secure`를 끄고, 개발용 로그인(`POST /dev/login`)을 연다. 운영에서는 쓰지 않는다
- 개인 설정은 커밋되지 않는 `application-local.yml`에 두고 `--spring.profiles.active=dev,local`로 함께 켠다
- **`.env`는 앱마다 따로 둔다** (`backend/.env`, `frontend/.env`). 루트에 하나로 합치지 않는다
  - **FE에는 비밀 값을 넣지 않는다.** Vite는 `VITE_`로 시작하는 변수를 브라우저 번들에 그대로 넣으므로 누구나 볼 수 있다. OAuth 시크릿 같은 값은 `backend/.env`에만 둔다
  - 각 `.env`는 커밋하지 않고, 키 이름은 `.env.example`에 견본으로 남긴다

## 주요 명령

| 위치 | 명령 | 설명 |
|---|---|---|
| frontend | `pnpm lint` / `pnpm typecheck` | 린트 / 타입 체크 |
| frontend | `pnpm format` | Prettier 포맷 |
| frontend | `pnpm test` | 단위 테스트 (Vitest) |
| frontend | `pnpm test:e2e` | E2E 테스트 (최초 1회 `pnpm exec playwright install chromium`) |
| frontend | `pnpm api:generate` | 백엔드 OpenAPI 명세로 API 타입·Query 훅 생성 (백엔드 실행 필요) |
| backend | `./gradlew build` | 컴파일 + 테스트 |
| backend | `./gradlew test` | 테스트만 |

## Claude Code 서브에이전트

`.claude/agents/`에 검토용 서브에이전트가 있다. 구현은 메인 세션에서 하고, 에이전트는 검증·대조·검토만 한다 (파일을 고치지 않는다).

| 에이전트 | 하는 일 | 쓰는 MCP |
|---|---|---|
| `verifier` | FE·BE 린트·타입 체크·테스트를 돌리고 실패한 부분만 요약. 개발 서버가 떠 있으면 빌드하지 않는다 | |
| `contract-checker` | 코드와 `docs/api/api-spec.md`·정책 문서가 맞는지 대조 | |
| `db-reviewer` | N+1 쿼리, 인덱스 누락, 트랜잭션 병목 점검 | `mysql`, `context7` |

MCP 서버는 루트 `.mcp.json`에 있다 (처음 쓸 때 Claude Code가 사용 승인을 묻는다).

- **`mysql`**: 로컬 DB(3307)에 **읽기 전용 계정 `pokeletter_ro`**(SELECT만)로 연결한다. 운영 DB에는 연결하지 않는다
  - 계정은 DB 볼륨을 처음 만들 때 `docker/mysql-init/`이 자동으로 만든다
  - 이미 볼륨이 있으면 한 번 직접 만든다:
    ```bash
    docker compose exec -T mysql mysql -uroot -ppokeletter-root < docker/mysql-init/01-create-readonly-user.sql
    ```
  - 비밀번호는 로컬 개발용 기본값이다. 바꾸려면 Claude Code를 실행하는 셸에 `POKELETTER_RO_PASSWORD`를 넣는다
- **`context7`**: 라이브러리 최신 문서를 찾는다. 질문은 외부 서비스로 전송되므로 코드·데이터·접속 정보는 넣지 않는다

## 프론트만 띄우기 (목 모드)

백엔드 없이 프론트엔드만 `pnpm dev`로 띄우면 브라우저 안의 목 API로 동작한다. 별도 미리보기 사이트는 두지 않는다 (Netlify는 2026-12-14에 삭제했다, #193).

- **데이터는 브라우저 로컬스토리지에만 저장된다.** 로그인 버튼은 바로 `/me`로 간다. `frontend/.env.local`에 `VITE_API_MOCK=false`를 넣으면 실제 서버에 붙는다
- **테스트용 임시 시계:** 화면 아래쪽 가운데 막대에서 "12/25로", "+3시간"으로 공개 후 화면과 3시간 구간 한도를 확인한다. 새로고침하면 오늘로 돌아온다. 운영 빌드(`VITE_API_MOCK=false`)에는 들어가지 않는다
- **샘플 편지:** 목에는 기본으로 편지가 없다(#209). 같은 막대의 "샘플 편지"를 누르면 포켓몬 트리(피카츄·파이리·이브이), 유나이트 작별 편지, 데모 트리(`/t/demoTree01`)에 샘플 편지가 채워져 장식이 달린 트리와 공개 후 화면, 쪽 넘김을 볼 수 있다. 채운 편지는 로컬스토리지에 남는다. 운영 빌드에는 들어가지 않는다
- **포켓몬·볼 이미지와 PokéAPI는 그대로 쓸 수 있다.** 이미지는 `raw.githubusercontent.com`의 PokéAPI 스프라이트를 직접 불러오고, 에디터(`/editor`)는 브라우저에서 `pokeapi.co`를 호출한다
- 실제 로그인·서버 연동은 목 모드로 확인되지 않는다. 운영 배포는 `main` 병합 시 GitHub Actions가 한다 (`deploy/README.md`)

## 구조

```
poke-letter/
├── frontend/
│   └── src/
│       ├── routes/          # TanStack Router 파일 기반 라우트 (routeTree.gen.ts 자동 생성)
│       ├── pages/           # 화면 컴포넌트
│       ├── components/ui/   # shadcn/ui 컴포넌트 (pnpm dlx shadcn@latest add <name>)
│       ├── api/generated/   # orval 생성 코드 (직접 수정 금지)
│       └── lib/
├── backend/
│   └── src/main/
│       ├── java/com/pokeletter/
│       └── resources/
│           ├── application.yml
│           └── db/migration/   # Flyway 마이그레이션 (V1__설명.sql)
├── compose.yaml
└── .github/
```

## 기획 단계에서 결정할 것

- 인증 방식 (세션 / JWT / 소셜 로그인) — 현재 `SecurityConfig`는 헬스 체크·API 문서만 공개하고 나머지는 차단
- 배포 대상
