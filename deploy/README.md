# 운영 배포 (Oracle VM)

VM 1대에서 컨테이너 3개를 띄운다. 배경은 [인프라 문서](../docs/planning/infra.md)에 있다.

```
방문자 ──▶ web (Caddy, 80/443) ──┬─ /api/*, /oauth2/*, /login/oauth2/* → app (Spring Boot, 8080)
                                 └─ 그 외 → FE 정적 파일 (/me, /t/:treeId 등은 index.html)
app ──▶ mysql (공식 mysql:8.4, 외부 포트 없음)
```

| 컨테이너 | 이미지 | 만드는 곳 |
|---|---|---|
| `web` | FE 빌드 결과 + Caddy | `frontend/Dockerfile` |
| `app` | Spring Boot | `backend/Dockerfile` |
| `mysql` | 공식 `mysql:8.4` | 만들지 않는다. 데이터는 `mysql-data` 볼륨 |

지금은 **VM에서 저장소를 받아 직접 빌드**한다. VM이 arm64라 이미지도 arm64로 만들어진다. 레지스트리와 자동 배포는 나중에 붙인다.

모든 명령은 이 `deploy/` 폴더에서 실행한다.

## 처음 배포

1. VM에 Docker와 Git을 설치하고 저장소를 받는다

   ```bash
   git clone https://github.com/Pevelovers/poke-letter.git
   cd poke-letter/deploy
   ```

2. 환경 변수 파일을 만들고 값을 채운다

   ```bash
   cp .env.example .env
   nano .env
   ```

3. 방화벽에서 80, 443(TCP)과 443(UDP)을 연다. OCI 보안 목록과 VM 안 방화벽 **둘 다** 열어야 한다
4. DuckDNS의 A 레코드를 VM 공인 IP로 바꾼다
5. 빌드하고 띄운다

   ```bash
   docker compose up -d --build
   ```

6. 포켓몬·볼 시드 데이터를 넣는다 (처음 한 번)

   ```bash
   docker compose run --rm app --spring.profiles.active=seed
   ```

7. 확인한다

   ```bash
   docker compose ps
   docker compose logs -f app
   ```

   브라우저에서 사이트 주소를 열고 로그인까지 해 본다.

## 업데이트

```bash
git pull
docker compose up -d --build
```

바뀐 이미지의 컨테이너만 다시 뜬다. 앱이 다시 뜨는 몇 초 동안 접속이 끊기고, 로그인 세션은 서버 메모리에 있어 **모두 다시 로그인해야 한다**. 스키마 변경은 앱이 시작할 때 Flyway가 적용한다.

## 로컬에서 시험

`.env`에서 아래처럼 바꾸면 HTTP로 뜬다. OAuth 앱에 등록된 로컬 콜백 주소(`http://localhost:8080/login/oauth2/code/{provider}`)에 맞춰 8080 포트를 쓴다. 개발용 `bootRun`이 8080을 쓰고 있으면 먼저 끈다.

```
SITE_ADDRESS=:80
HTTP_PORT=8080
SESSION_COOKIE_SECURE=false
```

OAuth 키는 `backend/.env`의 값을 그대로 넣으면 된다.

```bash
docker compose up -d --build
```

아래 주소를 연다.

```
http://localhost:8080
```

끝나면 `docker compose down`으로 내린다 (`-v`를 붙이면 DB 데이터도 지워진다).

## 주의

- **`docker compose down -v`는 DB 데이터와 인증서를 지운다.** 운영에서는 쓰지 않는다
- `.env`는 커밋하지 않는다
- 백업(`mysqldump` → 오브젝트 스토리지)은 별도 작업이다 (IN-4)
