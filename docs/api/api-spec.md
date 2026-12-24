# API 명세

> 버전 1.16 · 2026-12-24 · 상태: **확정** (구현 중 바뀌는 내용은 새 버전으로 기록)
> 2026-11-20 개정 (#38, BE 구현 전이라 하위 호환 없이 바꿈): 숨김 랜덤을 없애고 선택기의 랜덤 선택 버튼으로 바꿈, 선택 확인 창, 이로치 2%, 공개 전 이로치 볼 반짝임, 공개 후 트리에 포켓몬 표시
> 2026-11-20 개정 (#44): 키우미집 컨셉. 메시지와 함께 포켓몬을 고르는 것은 트리 주인에게 맡기는 것이고, 트리 주인은 트리 주변에 함께 지낼 포켓몬을 최대 6마리 배치한다 (걸어 다님, 이로치 2%) (BE 구현 전, 필드 추가와 새 엔드포인트라 하위 호환)
> 2026-12-01 개정 (#58, BE 트리 API 구현 전): 트리 이름 대신 트리 주인 닉네임을 받는다. 트리 응답의 `name` → `ownerNickname`, `GET /me`에 `nickname` 추가, `INAPPROPRIATE_NAME` → `INAPPROPRIATE_NICKNAME`
> 2026-12-02 개정 (#70): 공개 후에도 트리에 볼을 그대로 달고(이로치 볼 반짝임 유지), 포켓몬 스프라이트는 열린 편지지에 보여 준다. 방문자는 공개 후 볼을 눌러 포켓몬만 본다
> 2026-12-02 개정 (#80): 이로치 주소는 저장하지 않고 일반 스프라이트 주소에서 만든다(`shinyImageUrl`은 항상 문자열). 이로치 그림이 없는 폼은 0개(2026-12-02 확인). 낡은 내용 정리: CSRF 현재 상태, `NOT_FOUND` 에러, `fields` 형식, #74 전 대체 팩 빈 목록
> 2026-12-02 개정 (#81, BE 메시지 API 구현 전이라 실제 영향 없음): 메시지 보내기 요청에 중복 저장 방지 번호 `requestId`(필수) 추가. 같은 트리에 같은 `requestId`가 다시 오면 새로 저장하지 않고 `200 OK`로 처음 저장한 편지를 돌려준다
> 2026-12-03 개정 (#89, 테이블 검토 [TD-*](../planning/mvp-reset/decisions-2026-12-03.md)): `DELETE /me`를 7일 유예로 바꿈. `GET /trees/{treeId}`의 `companions` 의미 변경(직접 고른 포켓몬 → 12/25 이후 답장을 연 포켓몬, `slot`·`shiny` 없음)과 주인 전용 `replies` 추가. `PUT /trees/{treeId}/companions` 삭제. 글자 수는 코드 포인트, 줄바꿈 1자. 닉네임 사칭 단어 거절. `companions`는 지금 구현에서 항상 빈 배열이라 형태가 바뀌어도 실제 영향은 없다 (BE DTO 수정은 별도 이슈)
> 2026-12-04 개정 (#96): 6장 포켓몬 공용 트리 계약 확정. `GET /trees/{treeId}`의 `replies`·`companions` 항목 형태 확정(`pokemon` 객체), 답장 열기 API, 공용 편지 신고, 랜딩. 새 에러 코드. 공용 트리는 구현 전이라 실제 영향 없음
> 2026-12-04 개정 (#97): 7장 유나이트 작별 트리 계약 확정. `GET /config`에 `uniteCloseAt` 추가(필드 추가라 하위 호환). 유나이트 닉네임에 운영자 사칭 단어 거절, 서버 IP 제한. 유나이트는 구현 전이라 실제 영향 없음
> 2026-12-04 개정 (#17): 메시지 열어 보기 `size` 범위를 1~50으로 정함(유나이트 트리와 같음). 오래된 순 정렬과 확인 순서 명시
> 2026-12-04 개정 (#105): 탈퇴 유예 중 로그인 복구를 `GET /me`의 `withdrawalCancelled`로 알림(필드 추가). 7일 지난 계정의 로그인, 다른 기기 세션 처리, 삭제 작업 시각 명시
> 근거: [기능 정의서](../product/features.md), [정책 정의서](../product/policies.md), [ERD](../product/erd.md)
> 구현 후에는 springdoc이 만드는 OpenAPI(`/v3/api-docs`)가 단일 출처가 되고, FE 타입은 `pnpm api:generate`로 생성한다. 이 문서는 구현 전 합의용 계약이다.
> 2026-12-10 개정 (#152): 공통에 제어 문자 제거 규칙 추가(POL-MSG-07, 구현 #148). 3장에 남아 있던 "답장 열기 API는 별도 이슈" 문장을 6장 확정 내용으로 바꿈
> 2026-12-16 개정 (#300, **API 형태 변경 없음**): 코드와 대조. 공유 링크 미리보기 태그를 구현대로 고침(설명은 서비스 이름과 부제만 #275, 이미지·태그 목록), `companions`의 지금 DTO가 옛 형태라는 점(#110), 모아보기·내보내기 미구현 표시(#149, #151), 랜딩 공동 1등 규칙, "하루 한도" → 구간 한도, `permitAll` 목록에 API 문서 경로 추가
> 2026-12-16 개정 (#288, 신규 API): 포켓몬 트리 찾기의 인기 포켓몬 `GET /pokemon-trees/popular` 추가 (#271, 6장)
> 2026-12-16 개정 (#274, **API 형태 변경 없음**): 편지 한도와 랜딩 인기 순위 구간을 0·3·6·9·12·15·18·21시 KST 3시간 구간으로 줄임 (#272). `windowEndsAt`, `popular.from`·`to`의 간격만 3시간이 된다 (6장)
> 2026-12-14 개정 (#174, 출시 전이라 하위 호환 없이 바꿈): 공용 편지 한도와 랜딩 인기 순위를 0·6·12·18시 KST 6시간 구간으로 통일하고 `me` 필드·에러 코드 이름을 바꿈 (6장)
>
> 2026-12-23 개정 (#150, 하위 호환): 1/31 읽기 전용을 개인 트리에도 적용. 친구 편지 쓰기 `403 LETTERS_CLOSED`, 트리 만들기 새 코드 `403 TREE_CREATION_CLOSED`, 계정이 없는 사람의 로그인은 계정을 만들지 않고 `/?loginError=signup-closed`로 보낸다(2장). 트리 보기 응답(방문자 비공개 응답 포함)에 `acceptingLetters` 추가(3장). 기존 필드는 그대로다
>
> 2026-12-23 개정 (#406, 신규 API): 내가 보낸 포켓몬 편지 목록 `GET /me/public-letters` 추가(6장). 편지 이미지 저장(#151)이 내 트리 안에서 보낸 편지를 찾는 데 쓴다. 텍스트 내보내기 `GET /trees/{treeId}/messages/export`는 FE 이미지 저장으로 바꿔 만들지 않는다(4장, 구현된 적 없음)
>
> 2026-12-16 개정 (#329): 링크 미리보기 제목을 "{닉네임} 의 트리에 마음을 남겨주세요"로 바꿈
>
> 2026-12-24 개정 (#24, **API 형태 변경 없음**): 구현 상태 표시 정리. 받은 포켓몬 모아보기(#149, 구현 #363)의 미구현 표시를 지우고 정렬·보낸 사람·페이지 규칙을 적음. 트리 옆 포켓몬 `companions`(#110, 구현 #364)를 P1 구현됨으로 고치고 같은 시각의 순서를 적음. 대체 팩(#74)은 만들지 않기로 해 `ornament` 팩은 빈 목록 그대로다

## 공통

- **Base URL:** `https://pokeletter.duckdns.org/api/v1` (FE와 같은 도메인, 로컬은 Vite 프록시)
- **형식:** JSON, UTF-8, 필드는 camelCase
- **시각:** ISO-8601, 오프셋 포함 (`2026-12-25T00:00:00+09:00`)
- **인증:** OAuth 로그인 후 세션 쿠키 (`HttpOnly`, `Secure`, `SameSite=Lax`)
- **CSRF:** 로그인이 필요한 `POST`·`DELETE`는 `X-XSRF-TOKEN` 헤더를 보내야 한다. 값은 `XSRF-TOKEN` 쿠키에서 읽는다 (POL-ABU-04). 익명 메시지 작성은 세션이 없으므로 대상이 아니다
- **글자 수:** 모든 길이 검증(`nickname`, `content` 등)은 **유니코드 코드 포인트**로 센다. FE(`Array.from(value).length`)·BE(`codePointCount`)·DB(`VARCHAR(n)`)가 같은 기준이다. 서버는 저장 전에 `\r\n`, `\r`을 `\n`으로 바꾸고, 줄바꿈은 1자로 센다. 예: 🎄 300개는 300자, 👨‍👩‍👧는 5자 (2026-12-03 TD-12, [정책 공통](../product/policies.md#공통))
- **제어 문자 제거:** 줄바꿈을 정규화한 뒤 줄바꿈(`\n`)을 뺀 제어 문자(유니코드 `Cc`, 탭 포함)와 글자 방향 문자(U+202A~U+202E, U+2066~U+2069)를 지우고, 그다음 앞뒤 공백 제거·글자 수 확인·필터 검사를 한다. ZWJ(U+200D) 등 그 밖의 서식 문자는 남긴다. 지운 뒤 비면 `400 INVALID_INPUT`이다 (POL-MSG-07, 2026-12-10 #148)
- **시간대:** 서버·DB 모두 KST(`Asia/Seoul`)로 동작한다 (TD-13). 응답 시각은 지금처럼 오프셋을 붙여 준다
- **ID:** 트리는 `treeId` = `trees.public_id`(10자 문자열), 메시지는 숫자 `messageId`, 캐릭터는 숫자 `characterId`

### 에러 응답

```json
{ "code": "TREE_NOT_FOUND", "message": "트리를 찾을 수 없어요." }
```

| HTTP | code | 상황 |
|---|---|---|
| 400 | `INVALID_INPUT` | 길이, 필수값 등 검증 실패. `fields`에 필드별 사유를 넣는다 |
| 422 | `INAPPROPRIATE_CONTENT` | 메시지 닉네임·내용에 욕설·음담패설이 있고 `allowMasking=false`. 저장하지 않는다. `fields`에 칸 이름과 사유만 넣고 감지된 단어는 넣지 않는다 (POL-FLT-07) |
| 400 | `INAPPROPRIATE_NICKNAME` | 트리 주인 닉네임, **유나이트 편지 작성자 닉네임**(사칭 단어만, 2026-12-04 TD-30)에 욕설·음담패설이나 **운영자 사칭 단어**("운영자", "관리자", "포케레터", "PokéLetter", "admin" 등, 2026-12-03 TD-15)가 있음. 감지된 단어는 응답에 넣지 않는다 (POL-FLT-06, POL-TRE-02). 2026-12-01 `INAPPROPRIATE_NAME`에서 변경 (#58) |
| 401 | `UNAUTHORIZED` | 로그인 필요 |
| 403 | `FORBIDDEN` | 내 트리가 아님, CSRF 실패 |
| 403 | `LETTER_PRIVATE` | 작성자 외의 사람이 나만 보기 포켓몬 편지를 요청함. 본문은 반환하지 않는다 |
| 403 | `NOT_REVEALED` | 공개 시각 전에 내용을 요청함 |
| 404 | `TREE_NOT_FOUND` / `MESSAGE_NOT_FOUND` / `CHARACTER_NOT_FOUND` / `BALL_NOT_FOUND` | 트리 주인이 탈퇴를 신청해 7일 유예 중이면 그 트리도 `TREE_NOT_FOUND`다 (POL-PRV-03) |
| 409 | `REPLY_NOT_READY` | 고유 답장과 공통 문구가 모두 없어 아직 열 수 없음 (6장) |
| 404 | `POKEMON_NOT_FOUND` / `LETTER_NOT_FOUND` / `REPLY_NOT_FOUND` / `UNITE_CHARACTER_NOT_FOUND` | 공용 트리의 도감 번호, 공용 편지, 답장이 없음. 숨긴 편지와 탈퇴 유예 중인 작성자의 편지도 없는 것으로 본다 (6장) |
| 404 | `NOT_FOUND` | 알 수 없는 주소. 어느 엔드포인트에도 맞지 않는 경로를 요청함 ("요청한 주소를 찾을 수 없어요.") |
| 409 | `TREE_ALREADY_EXISTS` | 이미 트리가 있음 (POL-TRE-01) |
| 409 | `TREE_FULL` | 트리당 최대 메시지 수 초과 (POL-ABU-03). 이미 저장된 `requestId`의 재요청은 `200 OK`로 원래 편지를 돌려준다 (#81) |
| 409 | `NICKNAME_REQUIRED` | 닉네임을 정하지 않은 계정이 공용 편지를 씀 (POL-PUB-03) |
| 409 | `LETTER_LIMIT` / `POKEMON_LETTER_LIMIT` | 공용 편지 3시간 구간에 3통 / 같은 포켓몬 구간에 1통 초과 (POL-PUB-05) |
| 403 | `LETTERS_CLOSED` | 편지를 받지 않는 기간. 개인 트리와 공용 트리는 1/31 이후(US-09, #150), 유나이트 트리는 2027-03-23 09:00 이후 |
| 403 | `TREE_CREATION_CLOSED` | 1/31 이후 트리 만들기 ("새 트리는 만들 수 없어요.", US-09 E3, #150) |
| 429 | `TOO_MANY_REQUESTS` | Rate Limit 초과. `Retry-After` 헤더 포함 (POL-ABU-01) |
| 500 | `INTERNAL_ERROR` | |

```json
{
  "code": "INVALID_INPUT",
  "message": "입력값을 확인해 주세요.",
  "fields": { "content": "1~500자로 입력해 주세요." }
}
```

- `fields`: 칸 이름 → 사유 맵(`{ "칸 이름": "사유" }`). 해당하는 칸이 없으면 필드째 뺀다

---

## 1. 설정

### `GET /config` — 앱 설정 (누구나)

FE가 시작할 때 한 번 부른다.

```json
{
  "revealAt": "2026-12-25T00:00:00+09:00",
  "serverTime": "2026-12-01T10:00:00+09:00",
  "loginProviders": ["google", "kakao"],
  "characterPack": "pokemon",
  "notice": null,
  "uniteCloseAt": "2027-03-23T09:00:00+09:00"
}
```

| 필드 | 설명 |
|---|---|
| serverTime | 남은 시간 표시에 쓴다. 공개 여부 판단은 서버가 한다 (POL-RVL-04) |
| loginProviders | 켜진 제공자만 (POL-ACC-02) |
| characterPack | `pokemon` 또는 `ornament`. `ornament`면 FE는 포켓몬 선택기 대신 오너먼트 선택기를 보여 준다 (POL-IP-02) |
| notice | 공지 배너 문구 또는 `null` (F-OPS-03) |
| uniteCloseAt | 유나이트 작별 트리 접수 마감 시각. 서버 설정 `UNITE_CLOSE_AT` (2026-12-04 #97, TD-23). FE는 이 시각이 지나면 랜딩의 "포켓몬 유나이트" 버튼을 안내 단계(`?step=unite`)로 보낸다 (POL-LND-06, 2026-12-15) |

## 2. 인증

Spring Security가 제공하는 경로를 그대로 쓴다. JSON API가 아니라 브라우저 이동 경로다.

| 경로 | 설명 |
|---|---|
| `GET /oauth2/authorization/{provider}` | 로그인 시작. `provider` = `google` \| `kakao` \| `naver` |
| `GET /login/oauth2/code/{provider}` | 제공자 콜백 (OAuth 앱 등록 시 Redirect URI) → 성공하면 `/me`로 이동 |

- 로그인에 실패하면 `/?loginError=true`로 보낸다
- **1/31 이후 새 계정 (#150):** 읽기 전용 시각(`LETTERS_CLOSE_AT`, 2027-01-31 00:00 KST) 이후 계정이 없는 사람이 로그인하면 계정을 만들지 않고 `/?loginError=signup-closed`로 보낸다. FE는 첫 화면에서 새로 가입할 수 없다고 안내한다 (POL-END-04)
  - 이미 있는 계정은 그대로 로그인한다. 탈퇴 유예 7일 안이면 탈퇴를 취소하고 로그인한다 (POL-PRV-03)
  - 7일이 지났는데 아직 지워지지 않은 탈퇴 계정은 지우기만 하고 새 계정을 만들지 않는다

OAuth 앱에 등록할 Redirect URI (운영 + 로컬):

| 제공자 | 운영 | 로컬 |
|---|---|---|
| 구글 | `https://pokeletter.duckdns.org/login/oauth2/code/google` | `http://localhost:8080/login/oauth2/code/google` |
| 카카오 | `https://pokeletter.duckdns.org/login/oauth2/code/kakao` | `http://localhost:8080/login/oauth2/code/kakao` |
| 네이버 | `https://pokeletter.duckdns.org/login/oauth2/code/naver` | `http://localhost:8080/login/oauth2/code/naver` |

- 로컬 포트는 Spring 기본값(8080) 기준이다. FE를 Vite 프록시로 띄울 때 콜백을 어느 포트로 받을지는 구현할 때 맞춘다
- 운영 서버는 리버스 프록시 뒤에 있으므로 Spring이 `X-Forwarded-*` 헤더로 `https://pokeletter.duckdns.org` 주소를 만들게 한다 (`server.forward-headers-strategy`)

OAuth 앱 등록 결과 (2026-11-18)

| 제공자 | 등록 계정 | 요청 정보 | 구현 시 주의 |
|---|---|---|---|
| 구글 | 서비스 전용 계정 `pokeletter.contact@gmail.com` | 범위 `openid`만 (민감하지 않은 범위라 게시할 때 인증 불필요) | Spring은 범위를 지정하지 않으면 `openid`, `profile`, `email`을 모두 요청하므로 `scope: openid`를 반드시 명시한다. 현재 "테스트" 상태라 테스트 사용자만 로그인할 수 있다. 출시 전에 "앱 게시"로 바꾼다. 로고는 올리지 않는다(브랜드 인증 필요) |
| 카카오 | 운영자 개인 카카오 계정 | 동의항목 모두 "사용 안 함". 회원번호만 받는다 | `client-id`는 **REST API 키**. 리다이렉트 URI와 Client Secret도 REST API 키에 등록되어 있다. OpenID Connect는 끔. 로그아웃 리다이렉트 URI, 호출 허용 IP는 설정하지 않음 |
| 네이버 | 운영자 개인 네이버 계정 | 제공 정보 선택 안 함 (회원 고유 식별자만) | "개발 중" 상태라 관리자·테스터만 로그인할 수 있다. 검수는 배포 후 신청한다 |

- 클라이언트 ID·시크릿은 저장소에 두지 않고 환경 변수로만 넣는다 (POL-OPS-04)
- 카카오 "연결 해제 웹훅"(사용자가 카카오 설정에서 연결을 끊을 때 알림)은 설정하지 않았다. P2 후보 (F-ACC-07)

> 위 두 경로는 `/api/v1` 아래가 아니다. 리버스 프록시에서 함께 백엔드로 넘겨야 한다.

- **탈퇴 유예 중 로그인 (2026-12-03 TD-10):** 탈퇴를 신청하고 7일이 지나지 않은 계정으로 로그인하면 탈퇴 신청을 자동으로 취소(복구)한다. FE는 "탈퇴 신청이 취소되었어요" 안내를 보여 준다. **서버는 로그인 직후 처음 부르는 `GET /me`에서 한 번만 `withdrawalCancelled: true`를 준다** (세션에 표시해 두고 읽으면 지운다, 2026-12-04 #105). 7일이 지났는데 삭제 작업이 아직 돌지 않은 계정으로 로그인하면 옛 계정을 지우고 새 계정으로 시작한다

### `GET /me` — 내 정보 (로그인)

```json
{
  "provider": "kakao",
  "nickname": "지우",
  "tree": { "treeId": "aB3dE5fG7h", "ownerNickname": "지우", "messageCount": 12 },
  "withdrawalCancelled": false,
  "pokemonLettersPrivate": true,
  "pokemonLettersAsked": false
}
```
- `pokemonLettersPrivate`는 나만 보기이거나 아직 고르지 않았으면 `true`다.
- `pokemonLettersAsked`는 설정을 한 번이라도 저장했으면 `true`다. `false`일 때만 공개 후 답장을 읽고 닫으면 공개 여부를 묻는다.
- `withdrawalCancelled`: 이번 로그인에서 탈퇴 신청이 취소됐으면 로그인 뒤 처음 한 번만 `true`. FE는 "탈퇴 신청이 취소되었어요"를 보여 준다 (위 "탈퇴 유예 중 로그인")
- `nickname`: 트리 주인 닉네임. 트리를 만들 때 정하므로 트리가 없으면 `null` (#58)
- 트리가 없으면 `"tree": null`
- 로그인하지 않았으면 `401`. 다른 기기에서 탈퇴를 신청해 유예 중인 계정의 남은 세션도 `401`
- 랜딩의 "편지 받기"가 이 화면(`/me`)으로 가며, `401`이면 FE가 로그인 화면으로 보낸다 (POL-LND-04, 2026-12-15)

### `POST /auth/logout` — 로그아웃 (로그인, CSRF)

`204 No Content`

### `PATCH /me/settings` — 포켓몬에게 쓴 편지 공개 설정 (로그인, CSRF)

요청과 성공 응답(`200 OK`)은 같은 형태다.

```json
{ "pokemonLettersPrivate": true }
```

- `true`면 나만 보기, `false`면 공개다. 같은 값을 저장해도 `pokemonLettersAsked`가 `true`가 된다.
- 이미 쓴 편지와 앞으로 쓸 편지 전체에 적용하며 1/31 이후에도 변경할 수 있다. 유나이트 편지에는 적용하지 않는다.
- 누락, `null`, 불리언 외의 값(문자열 `"true"`, 숫자 `1` 포함)은 `400 INVALID_INPUT`이다.
- 비로그인과 탈퇴 유예 중인 계정의 남은 세션은 `401 UNAUTHORIZED`, CSRF 검증 실패는 `403 FORBIDDEN`이다.

### `DELETE /me` — 탈퇴 신청 (로그인, CSRF)

**탈퇴를 신청하고 세션을 끝낸다.** 바로 지우지 않고 7일 동안 비활성으로 둔다 (POL-PRV-03, 2026-12-03 변경 TD-10, 이전: 계정·트리·받은 메시지를 즉시 삭제). `204 No Content`

- 서버는 `users.withdrawn_at`에 신청 시각을 적는다
- 7일 동안은 없는 사람처럼 숨긴다: 그 사람의 트리는 `GET /trees/{treeId}`와 `GET /t/{treeId}`에서 없는 트리로 보이고(`404 TREE_NOT_FOUND`, "트리를 찾을 수 없어요"), `POST /trees/{treeId}/messages`도 `404 TREE_NOT_FOUND`다. 쓴 공용 편지는 공용 트리·랜딩 순위·답장 계산에서 뺀다
- 7일 안에 같은 계정으로 로그인하면 자동으로 복구한다 (위 "탈퇴 유예 중 로그인")
- 7일이 지나면 하루 한 번(매일 04:00 KST) 도는 작업이 계정, 트리, 받은 메시지, 쓴 공용 편지, 답장을 연 기록을 영구 삭제한다. 그 뒤에는 같은 소셜 계정으로 새로 가입할 수 있다

## 3. 트리

### `POST /trees` — 트리 만들기 (로그인, CSRF)

요청
```json
{ "nickname": "지우" }
```
응답 `201 Created`
```json
{ "treeId": "aB3dE5fG7h", "ownerNickname": "지우", "shareUrl": "https://pokeletter.duckdns.org/t/aB3dE5fG7h" }
```
- 트리 이름은 받지 않는다. 트리 주인 **닉네임**을 받고, 화면에는 `지우의 트리`처럼 보인다. 문구는 FE가 조합한다 (#58)
- `nickname`: 앞뒤 공백을 지운 뒤 1~10자(코드 포인트). 계정에 저장하며 **바꿀 수 없다**. 다른 사람과 겹쳐도 된다. 욕설·음담패설이나 운영자 사칭 단어가 있으면 마스킹하지 않고 `400 INAPPROPRIATE_NICKNAME`으로 거절한다 (POL-TRE-02, POL-FLT-06)
- 이미 트리가 있으면 `409 TREE_ALREADY_EXISTS`
- **1/31 이후:** 읽기 전용 시각부터는 닉네임을 검사하기 전에 `403 TREE_CREATION_CLOSED`로 거절하고 닉네임도 정하지 않는다 (US-09 E3, #150)

### `PATCH /trees/{treeId}/settings` — 편지 수 비공개 설정 (#351)

주인만 로그인과 CSRF 검증 후 변경한다. 요청과 성공 응답(200)은 같은 형태다.

```json
{ "hideMessageCount": true }
```

기존·신규 트리 모두 기본값은 false다. 같은 값으로 다시 요청해도 결과는 같다.
누락·null·불리언 외 입력은 400 INVALID_INPUT, 비로그인은 401 UNAUTHORIZED,
다른 사용자 또는 CSRF 실패는 403 FORBIDDEN, 없는 트리는 404 TREE_NOT_FOUND다.

### `GET /trees/{treeId}` — 트리 보기 (누구나)

**비공개 방문자 응답 변경 (#351, BREAKING CHANGE)**

- `hideMessageCount && !isOwner`이면 로그인 여부와 12/25 공개 시각에 관계없이 매번 무작위 활성 볼 10개를 준다. 모든 유효한 page에서 동일한 규칙을 적용하고 음수는 400이다.
- 각 장식은 `{"ball":{"ballId":4,"name":"몬스터볼","imageUrl":"https://..."}}` 형태다. messageId, nickname, createdAt, shiny, character를 생략한다.
- 최상위에는 treeId, ownerNickname, isOwner, revealed, acceptingLetters, hideMessageCount, full, decorations, companions만 보낸다 (`acceptingLetters`는 2026-12-23 #150 추가). messageCount, page 전체와 replies는 키 자체가 없다. full은 친구 편지 200통부터 true다.
- 시스템 답장 장식과 본문은 주인 전용이다. 트리 옆 포켓몬 정책은 그대로 둔다. 모든 조회 응답은 no-store다.

**주인 또는 공개 트리 응답**

쿼리: `page` (0부터, 기본 0), 페이지당 10개 (A-04). 친구 편지 장식은 최신순(`createdAt DESC, messageId DESC`)으로 정렬한 뒤 페이지를 나눈다.

```json
{
  "treeId": "aB3dE5fG7h",
  "ownerNickname": "지우",
  "isOwner": true,
  "hideMessageCount": false,
  "revealed": false,
  "acceptingLetters": true,
  "messageCount": 23,
  "full": false,
  "decorations": [
    { "messageId": 101, "nickname": "피카츄친구", "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." }, "shiny": true, "character": null, "createdAt": "2026-12-02T21:14:00+09:00" }
  ],
  "companions": [
    { "dexNo": 385, "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://.../sprites/pokemon/385.png", "shinyImageUrl": "https://.../sprites/pokemon/shiny/385.png" } }
  ],
  "replies": [
    { "dexNo": 385, "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://...", "shinyImageUrl": "https://..." }, "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." }, "opened": false, "ready": false, "repliedAt": "2026-12-25T00:00:00+09:00" }
  ],
  "page": { "number": 0, "size": 10, "totalPages": 3 }
}
```
- **메시지 내용은 공개 여부와 상관없이 이 응답에 없다** (POL-RVL-03)
- `character`: 공개 전에는 `null` (POL-RVL-01). 공개 후에는 `{ "characterId", "name", "imageUrl" }`이고 주인과 공개 트리 방문자가 받는다. FE는 공개 후에도 트리에 볼을 달고, 볼을 누르면 이 포켓몬을 보여 준다 (POL-RVL-03, 2026-12-02 변경 #70). 이로치면 `imageUrl`이 이로치 이미지다
- `shiny`: 이로치 당첨 여부. 공개 전에도 내려준다. FE는 공개 전후 모두 이로치 볼에 반짝임을 표시한다 (POL-CHR-12)
- `isOwner`: 로그인한 주인이면 `true` → FE가 삭제·개봉 버튼을 보여 준다
- `full`: 메시지가 최대치(200개)면 `true` → FE가 "메시지 남기기" 버튼을 숨긴다 (F-TRE-09)
- `acceptingLetters`: 서버 시각이 읽기 전용 시각(`LETTERS_CLOSE_AT`) 전이면 `true`. `false`면 메시지 보내기가 `403 LETTERS_CLOSED`다. FE는 버튼을 숨기지 않고, 누르면 지금은 보낼 수 없다고 안내한다 (US-09, 2026-12-23 #150)
- `companions`: **트리 옆을 걷는 포켓몬 = 12/25 이후 트리 주인이 답장을 연 포켓몬 전체** (2026-12-03 의미 변경 TD-07~09, 이전: 트리 주인이 직접 고른 0~6마리). 필드 이름은 그대로다 (POL-CMP-08~12)
  - **누구나 받는다**(방문자 포함). 페이지와 상관없이 항상 전체를 준다. 공개 전에는 연 답장이 없으므로 빈 배열이다
  - 6마리로 줄이지 않는다. 많아야 수십 마리이고, **6마리를 무작위로 고르는 것과 이로치(한 마리당 2%)는 FE가 새로고침마다 뽑는다** (POL-CMP-10, 11). 서버가 무작위를 하지 않으므로 같은 요청에 같은 응답이 나가 캐시·ETag를 쓸 수 있다
  - `slot`과 `shiny`는 없앴다. 이로치는 저장하지 않으므로 FE가 뽑은 결과에 따라 `imageUrl` 또는 `shinyImageUrl`을 쓴다
  - 숨겨진 답장(POL-PUB-07)의 포켓몬은 넣지 않는다. 숨김을 되돌리면 다시 들어간다
  - 항목 형태는 [6장](#6-포켓몬-공용-트리) `pokemon` 객체로 확정했다 (2026-12-04 #96). 지금 구현은 항상 빈 배열이다
  - **주의 (2026-12-16 대조):** 지금 BE DTO(`TreeDtos.Companion`)는 옛 형태(`slot`, `shiny`, `character`)로 남아 있어, OpenAPI와 FE 생성 타입도 옛 형태다. 항상 빈 배열이라 실제 응답에는 영향이 없다. #110에서 위 확정 형태로 바꾼다
- `replies`: **포켓몬 답장 장식. 트리 주인(`isOwner = true`)에게만 넣고, 방문자 응답에는 필드째 넣지 않는다** (POL-PUB-08, 2026-12-03 TD-05)
  - 친구 편지 `decorations`와 섞지 않고 따로 **페이지 없이 전부** 준다. `messageCount`, `full`, `page`는 친구 편지만 센다 (답장은 200개 제한 밖, POL-PUB-07)
  - 답장 1통 = 트리 주인이 숨기지 않은 공용 편지를 1통 이상 보낸 포켓몬 하나. 공개 전에는 빈 배열이다
  - 항목 형태, 몬스터볼 고정, `opened`, 답장 열기 API는 [6장](#6-포켓몬-공용-트리)에 있다 (2026-12-04 #96)
- `ball`: 장식으로 달린 볼. 작성자가 고른 것이라 공개 전에도 보여 준다 (POL-CHR-10). 대체 팩이면 일반 크리스마스 볼로 바꿔 돌려준다 (POL-IP-02)

### ~~`PUT /trees/{treeId}/companions`~~ — 삭제 (2026-12-03)

트리 주인이 함께 지낼 포켓몬을 직접 고르는 기능을 없애 이 엔드포인트도 없앤다 (TD-06, POL-CMP-01~05 폐지). 구현된 적이 없다. 트리 옆 포켓몬은 답장을 열면 정해진다 (`GET /trees/{treeId}`의 `companions`).

- 답장 열기는 [6장](#post-treestreeidrepliesdexnoopen--답장-열기-트리-주인-csrf-공개-후)의 `POST /trees/{treeId}/replies/{dexNo}/open`이다 (2026-12-04 #96). 열었다는 사실을 `reply_openings`에 저장한다 (POL-CMP-12)

### `GET /t/{treeId}` — 공유 링크 HTML (누구나, `/api` 밖)

JSON API가 아니다. 리버스 프록시가 `/t/*` 요청을 백엔드로 넘기고, 백엔드는 FE의 `index.html`에 트리별 Open Graph 메타 태그를 채워 돌려준다 (F-TRE-08). 그 뒤 화면은 SPA가 그린다.

```html
<title>지우의 트리에 마음을 남겨주세요</title>
<meta property="og:type" content="website" />
<meta property="og:site_name" content="PokéLetter" />
<meta property="og:title" content="지우의 트리에 마음을 남겨주세요" />
<meta property="og:description" content="PokéLetter — 키우미집에서 맞이하는 크리스마스" />
<meta property="og:image" content="https://pokeletter.duckdns.org/art-temp/og-image.jpg" />
<meta property="og:image:width" content="800" />
<meta property="og:image:height" content="400" />
<meta property="og:locale" content="ko_KR" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="description" content="PokéLetter — 키우미집에서 맞이하는 크리스마스" />
```
- 제목만 트리마다 다르다. **설명은 서비스 이름과 부제만 쓴다** (2026-12-16 #275, 이전: "PokéLetter · 12월 25일에 열려요". 날짜까지 붙이면 미리보기에서 "12…" 뒤가 잘렸다)
- FE `index.html`에 이미 있는 미리보기 태그는 지우고 위 태그 한 벌만 넣는다. `index.html`은 `FE_INDEX_URL`에서 받아 5분 동안 쓰고, 받지 못하면 대체 HTML을 쓴다 (#269)
- 트리 주인 닉네임과 모든 값은 HTML 이스케이프해서 넣는다 (XSS 방지)
- 없는 트리면 제목도 공통 문구(`PokéLetter — 키우미집에서 맞이하는 크리스마스`)로 돌려주고 화면에서 "트리를 찾을 수 없어요"를 보여 준다. 탈퇴 유예 중인 트리 주인의 트리도 같다 (POL-PRV-03)
- `og:image`는 공통 이미지 1장이다. 트리별 이미지 생성은 하지 않는다

## 4. 메시지

### `POST /trees/{treeId}/messages` — 메시지 보내기 (누구나)

요청
```json
{ "requestId": "0b8f3c1e-6f7a-4c2e-9d55-3a1f0e2b7c41", "nickname": "피카츄친구", "content": "메리 크리스마스!", "characterId": 13300, "shiny": false, "ballId": 4, "allowMasking": false }
```
응답 `201 Created` (처음 저장) · `200 OK` (같은 `requestId` 재요청, 아래 참고)
```json
{
  "messageId": 101,
  "nickname": "피카츄친구",
  "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." },
  "shiny": false,
  "character": { "characterId": 13300, "name": "이브이", "imageUrl": "https://..." }
}
```
- `character`는 항상 있다. 이로치면 `imageUrl`이 이로치 이미지다
- `requestId` 필수: 중복 저장 방지 번호(멱등성 키). UUID 문자열(36자). 없거나 UUID 형식이 아니면 `400 INVALID_INPUT` (`fields.requestId`) (#81)
  - FE는 편지 임시 저장(draft)을 만들 때 `crypto.randomUUID()`로 만들어 draft와 함께 보관하고, 전송에 성공해 draft를 지울 때 함께 지운다 (POL-MSG-05)
  - 실패 후 다시 보낼 때는 같은 `requestId`를 그대로 쓴다. 응답이 오는 길에 끊겨 서버에는 저장됐는데 화면은 실패로 보이는 경우, 같은 편지가 두 번 저장되지 않게 한다
  - 사람을 식별하는 값이 아니다. 중복 판단 외의 용도(작성자 추적 등)로 쓰지 않는다
  - 같은 트리에 같은 `requestId`로 다시 오면 새로 저장하지 않고 **`200 OK` + 처음 저장한 편지의 응답**을 그대로 돌려준다. 내용이 달라도 처음 저장한 편지를 돌려준다 (이미 보내진 편지로 본다)
  - 이미 저장된 `requestId`의 재요청이면 트리가 200개여도 `409 TREE_FULL`이 아니라 `200 OK`로 원래 편지를 돌려준다
  - `422 INAPPROPRIATE_CONTENT`로 거절된 요청은 저장되지 않았으므로 같은 `requestId`로 다시 보내면 새 요청으로 처리한다
  - FE는 `201`과 `200`을 똑같이 "전송 완료"로 처리한다
- 검증: `nickname` 1~10자, `content` 1~500자(코드 포인트, 줄바꿈 1자. `\r\n`·`\r`은 `\n`으로 바꾼 뒤 센다), `characterId` 필수(활성 캐릭터, 없으면 `404 CHARACTER_NOT_FOUND`) (POL-MSG-01, 02)
- `shiny` (기본 `false`): FE가 확인 창에서 뽑은 이로치 당첨 결과 (POL-CHR-12). 서버는 검증하지 않고 저장한다
- 숨김 랜덤(`random`)과 `selectionType`은 없앴다. 랜덤 선택은 FE 작성 화면에서 한다 (POL-CHR-03, 04)
- `ballId` 필수: 활성 볼이어야 한다. 없으면 `404 BALL_NOT_FOUND`. FE는 작성 폼을 열 때 볼 하나를 무작위로 골라 둔다 (POL-CHR-10)
- `allowMasking` (기본 `true`): 필터에 걸렸을 때 마스킹해서 저장해도 되는지 (POL-FLT-07)
  - `false`: 걸리면 저장하지 않고 `422 INAPPROPRIATE_CONTENT` (`fields: { "content": "<사유>" }`처럼 걸린 칸 이름 → 사유). 걸리지 않으면 그대로 저장
  - `true`: 걸려도 마스킹해서 저장한다
  - FE 흐름: 첫 전송은 `false` → `422`면 보낸 닉네임·내용을 메모리에 기억 → 같은 내용이면 요청 없이 막음 → 바뀌었으면 `true`로 전송
  - 기본값이 `true`라 F-MSG-04(P1)를 구현하기 전의 FE는 이 필드 없이 보내면 지금처럼 바로 마스킹 저장된다
- 저장 전에 닉네임과 내용을 마스킹한다. 응답에는 마스킹된 닉네임을 돌려준다 (POL-FLT-01~03)
- `422` 거부도 Rate Limit 횟수에 포함한다 (POL-FLT-07)
- Rate Limit 초과 `429`, 트리 메시지 수 초과 `409 TREE_FULL` (새 편지일 때만)
- **1/31 이후:** 읽기 전용 시각부터는 `403 LETTERS_CLOSED`. 같은 `requestId`의 재요청도 막는다 (US-09, #150)
- 서버 처리 순서 (#81, 비관적 락은 #16)
  0. 읽기 전용 시각 이후면 → `403 LETTERS_CLOSED` (Rate Limit을 세지 않는다, #150)
  1. 입력 검증, 욕설 필터, 캐릭터·볼 확인 (잠그기 전)
  2. 트리 행 잠금 (`SELECT ... FOR UPDATE`)
  3. `(tree_id, request_id)`로 이미 저장된 편지가 있으면 → `200 OK` + 그 편지
  4. 편지 수가 200이면 → `409 TREE_FULL`
  5. 저장 → `201 Created`
  - 같은 `requestId` 두 요청이 동시에 와도 2번 잠금 때문에 차례로 처리된다. DB 제약 UNIQUE (`tree_id`, `request_id`)는 마지막 안전장치다
- FE는 `429`를 받으면 `Retry-After`로 남은 시간을 보여 주고, 임시 저장을 지우지 않는다 (POL-MSG-05)

### `GET /trees/{treeId}/messages` — 메시지 열어 보기 (트리 주인)

쿼리: `page`(0부터), `size`(기본 20, 1~50. 범위 밖이면 `400 INVALID_INPUT`). 최신순(`createdAt DESC, messageId DESC`) (POL-TRE-04)

공개 전 → `403 NOT_REVEALED`
공개 후 →
```json
{
  "messages": [
    {
      "messageId": 101,
      "nickname": "피카츄친구",
      "content": "메리 크리스마스!",
      "shiny": true,
      "character": { "characterId": 13300, "name": "이브이", "imageUrl": "https://.../shiny/133.png" },
      "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." },
      "createdAt": "2026-12-02T21:14:00+09:00"
    }
  ],
  "page": { "number": 0, "size": 20, "totalPages": 2 }
}
```
- 주인이 아니면 `403 FORBIDDEN`. 확인 순서: 트리 없음 `404 TREE_NOT_FOUND` → 주인 아님 `403 FORBIDDEN` → 공개 전 `403 NOT_REVEALED`. 그래서 주인이 아닌 사람은 공개 전에도 `FORBIDDEN`을 받는다

### `GET /trees/{treeId}/messages/{messageId}` — 메시지 하나 열기 (트리 주인)

개봉 연출에서 한 개씩 열 때 쓴다. 응답은 위 목록의 항목 하나와 같다. 공개 전 `403 NOT_REVEALED`.

### `DELETE /trees/{treeId}/messages/{messageId}` — 메시지 삭제 (트리 주인, CSRF)

`204 No Content` · 영구 삭제 (POL-MSG-06) · 공개 전에도 가능 · 친구 편지만 대상이다. 포켓몬 답장은 삭제할 수 없다 (POL-PUB-07)

### ~~`GET /trees/{treeId}/messages/export` — 내보내기~~ · **폐지** (2026-12-23, #151)

텍스트 파일 내보내기 대신 FE가 편지 창을 이미지(PNG)로 저장한다 (#151). 구현된 적이 없어 실제 영향은 없다. 내가 보낸 포켓몬 편지는 6장의 `GET /me/public-letters`로 찾는다

## 5. 캐릭터

### `GET /characters` — 선택 가능한 캐릭터 목록 (누구나)

선택기에서 한 번 받아 FE에서 검색한다. 약 1,100개.

```json
{
  "pack": "pokemon",
  "characters": [
    { "characterId": 2500, "dexNo": 25, "form": "base", "name": "피카츄", "generation": 1, "types": ["electric"], "imageUrl": "https://.../sprites/pokemon/25.png", "shinyImageUrl": "https://.../sprites/pokemon/shiny/25.png" },
    { "characterId": 2600, "dexNo": 26, "form": "base", "name": "라이츄", "generation": 1, "types": ["electric"], "imageUrl": "https://.../sprites/pokemon/26.png", "shinyImageUrl": "https://.../sprites/pokemon/shiny/26.png" },
    { "characterId": 2601, "dexNo": 26, "form": "alola", "name": "라이츄", "generation": 7, "types": ["electric", "psychic"], "imageUrl": "https://.../sprites/pokemon/10100.png", "shinyImageUrl": "https://.../sprites/pokemon/shiny/10100.png" }
  ]
}
```
- `Cache-Control: public, max-age=86400` + `ETag`. 목록이 거의 바뀌지 않는다
- 활성 팩이 `ornament`면 오너먼트 N종을 같은 형식으로 돌려준다 (POL-IP-02). **#74 전까지는 `"pack": "ornament"`와 빈 `characters`를 준다**
- `characterId` = 도감 번호 × 100 + 폼 번호 (ERD)
- `shinyImageUrl`: 이로치 스프라이트. **항상 문자열**이고 모든 항목에 있다. DB에 저장하지 않고 `imageUrl`의 `/sprites/pokemon/` 바로 아래에 `shiny/`를 끼워 만든다(`.../sprites/pokemon/25.png` → `.../sprites/pokemon/shiny/25.png`). `imageUrl`이 이 형식이 아니면 `imageUrl`과 같은 값을 준다 (POL-CHR-12)
  - 시드가 고르는 1,082개 폼(기본 1,025 + 리전폼 57)은 모두 이로치 그림이 있다(2026-12-02 확인). 그래도 불러오지 못하면 FE가 일반 그림 → 기본 오너먼트 순으로 대신 보여 준다 (POL-IP-03)
- `name`: **리전폼도 원래 이름 그대로**다. 같은 이름이 둘 이상 나올 수 있고, 이미지와 `form`으로 구분한다 (POL-CHR-06)
- `generation`: 폼이 처음 나온 세대 1~9 (POL-CHR-07)
- `types`: 1~2개, PokéAPI 영문 타입 이름. 한국어 표기 18종은 FE가 고정 매핑으로 가진다. 세대·타입 필터는 FE에서 처리한다 (POL-CHR-08)
- 활성 팩이 `ornament`면 `generation`, `types`는 `null`이고 FE는 필터를 숨긴다

### `GET /balls` — 장식용 볼 목록 (누구나)

볼 선택기와 트리 화면에서 쓴다. 38종.

```json
{
  "pack": "pokemon",
  "balls": [
    { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." },
    { "ballId": 1785, "name": "몬스터볼(히스이)", "imageUrl": "https://..." }
  ]
}
```
- `ballId` = PokéAPI 아이템 id. 예시의 히스이 볼 id는 설명용이다
- `name`: 일반 볼과 이름이 겹치는 히스이 볼 4종만 `(히스이)`를 붙인다 (POL-CHR-10)
- `Cache-Control: public, max-age=86400` + `ETag`
- 활성 팩이 `ornament`면 `"pack": "ornament"`와 빈 `balls`를 준다. **대체 팩은 만들지 않기로 했다** (2026-12-24 #74, POL-IP-05)

### `GET /trees/{treeId}/collection` — 받은 포켓몬 모아보기 (트리 주인) · P1 · 구현 (#149, #363)

공개 전 `403 NOT_REVEALED`

```json
{
  "items": [
    {
      "character": { "characterId": 2500, "name": "피카츄", "imageUrl": "https://..." },
      "shiny": false,
      "times": 3,
      "senders": ["피카츄친구", "로켓단", "웅이"],
      "firstReceivedAt": "2026-12-02T21:14:00+09:00"
    }
  ],
  "distinctCount": 9
}
```
- 전체 수, 수집률, 빈칸은 내려주지 않는다 (POL-CHR-05)
- 같은 포켓몬이라도 이로치는 따로 묶는다 (POL-CHR-12)
- 확인 순서는 `404 TREE_NOT_FOUND` → `403 FORBIDDEN`(트리 주인이 아님) → `403 NOT_REVEALED`
- 정렬: 도감 순서(`characters.sort_order`, 리전폼은 기본 폼 뒤), 같은 포켓몬이면 일반 먼저
- `senders`: 편지마다 한 명씩 받은 순서로 넣는다. 같은 사람이 여러 번 보내도 합치지 않는다. `times`는 `senders` 길이와 같다
- 친구 편지만 센다. 포켓몬 답장은 들어가지 않는다
- 페이지를 나누지 않는다. 트리 한 그루의 편지는 최대 200통이다

## 6. 포켓몬 공용 트리

> 2026-12-04 계약 확정 (#96). 근거: [결정 기록 TD-*](../planning/mvp-reset/decisions-2026-12-03.md), 표는 [ERD](../product/erd.md)의 `public_letters`, `reply_openings`, `reply_texts`, `public_letter_reports`
>
> 2026-12-14 개정 (#174): 편지 한도와 랜딩 인기 순위를 0·6·12·18시 KST 6시간 구간으로 통일. `me`의 `dailyLimit`·`sentToday`·`sentToThisPokemonToday` → `limit`·`sentInWindow`·`sentToThisPokemonInWindow`, `windowEndsAt` 추가. 에러 코드 `DAILY_LETTER_LIMIT`·`POKEMON_DAILY_LIMIT` → `LETTER_LIMIT`·`POKEMON_LETTER_LIMIT` (BREAKING, 출시 전)
> 2026-12-15 개정 (#205, **API 변경 없음**): 랜딩 개편(#203, #204)에 맞춰 FE 표시 설명만 고쳤다. `GET /landing`은 트리가 없으면 `popular: null`이고 FE는 빈 트리만 보여 준다(안내 문구 삭제), 랜딩 인기 트리는 구현됨(#117, #199), `uniteCloseAt`은 랜딩의 유나이트 버튼 마감 안내에도 쓴다, 랜딩의 "편지 받기"가 쓰는 `GET /me` 401 처리를 적었다

### 공통 규칙

- **트리 = 기본 종.** 주소의 `{dexNo}`는 전국도감 번호다. 리전폼·이로치는 기본 종 트리 하나로 묶는다 (POL-PUB-01)
- **`pokemon` 객체:** 트리를 대표하는 포켓몬. 그 종의 기본 폼(`characters`의 `form = base`)으로 만든다
  ```json
  { "dexNo": 385, "name": "지라치", "imageUrl": "https://.../sprites/pokemon/385.png", "shinyImageUrl": "https://.../sprites/pokemon/shiny/385.png" }
  ```
  대체 팩이면 오너먼트 이름과 이미지로 바꿔 준다 (POL-IP-02)
- **트리가 있는지:** 숨기지 않은 편지가 1통 이상 있으면 트리가 있다 (POL-PUB-02). 트리를 따로 저장하지 않는다
- **세지 않는 편지:** 숨긴 편지(`hidden`)와 탈퇴 유예 중인 작성자의 편지는 목록·편지 수·답장·순위 어디에도 넣지 않는다 (POL-PUB-07, 12)
- **글자 수:** `content` 1~500자, 공통 글자 수 기준과 같다
- **1/31 이후:** 읽기 전용이라 편지 쓰기가 막힌다 (US-09). 트리 보기 응답의 `acceptingLetters`로 알 수 있다

### `GET /pokemon-trees` — 트리가 있는 포켓몬 목록 (누구나)

트리 찾기 화면(US-13)이 쓴다. 이름 검색은 FE가 `GET /characters`로 하고, 이 목록으로 검색 결과의 편지 수를 표시한다. 검색 전에 보이는 인기 포켓몬은 아래 `GET /pokemon-trees/popular`를 쓴다 (#271).

```json
{ "trees": [ { "dexNo": 385, "letterCount": 42 }, { "dexNo": 25, "letterCount": 17 } ] }
```
- 편지 수가 많은 순 (인기순 노출). 편지가 없는 포켓몬은 넣지 않는다
- 많아야 1,025개(전체 종 수)라 페이지 없이 전부 준다. `Cache-Control: public, max-age=60`

### `GET /pokemon-trees/popular` — 인기 포켓몬 (누구나)

> 2026-12-16 계약 확정 (#271), 구현 #286. 트리 찾기 화면(US-13)의 검색 전 목록

```json
{
  "basis": "RECENT",
  "from": "2026-12-19T09:00:00+09:00",
  "to": "2026-12-19T12:00:00+09:00",
  "trees": [
    { "rank": 1, "dexNo": 25, "letterCount": 30 },
    { "rank": 1, "dexNo": 133, "letterCount": 12 },
    { "rank": 2, "dexNo": 4, "letterCount": 20 },
    { "rank": 3, "dexNo": 1, "letterCount": 9 },
    { "rank": 3, "dexNo": 7, "letterCount": 3 }
  ]
}
```
- 순위는 `GET /landing`과 같은 기준이다 (POL-PUB-13, POL-LND-01·02). `basis`: `RECENT`(방금 끝난 3시간 구간의 편지 수) 또는 `ALL_TIME`(그 구간에 편지가 없어 누적, `from`·`to`는 `null`)
- 같은 편지 수는 같은 순위이고 다음 순위를 건너뛰지 않는다(1·1·2·3위). 3위까지, 순위 → 누적 편지 수 → 도감 번호 순으로 **많아야 5개**. 구간에 편지를 받은 트리가 적으면 있는 만큼만 준다
- `letterCount`: **누적** 보이는 편지 수 (화면 표시용)
- 트리가 하나도 없으면 `{ "basis": "ALL_TIME", "from": null, "to": null, "trees": [] }`. 에러는 없다
- 랜딩과 같은 집계를 구간마다 한 번 하고 다음 구간까지 고정한다. 포켓몬 이름·이미지는 넣지 않는다(FE는 `GET /characters`에서 찾는다). `Cache-Control: public, max-age=60`

### `GET /pokemon-trees/{dexNo}` — 포켓몬 트리 보기 (누구나)

쿼리: `page` (0부터, 기본 0), 페이지당 10개 (개인 트리와 같음)

```json
{
  "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://...", "shinyImageUrl": "https://..." },
  "revealed": false,
  "acceptingLetters": true,
  "letterCount": 42,
  "decorations": [
    { "letterId": 9001, "nickname": "하늘", "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." }, "mine": false, "locked": true, "createdAt": "2026-12-19T21:14:00+09:00" }
  ],
  "me": { "limit": 3, "sentInWindow": 1, "sentToThisPokemonInWindow": true, "windowEndsAt": "2026-12-20T00:00:00+09:00", "replyReserved": true, "nicknameRequired": false },
  "page": { "number": 0, "size": 10, "totalPages": 5 }
}
```
- **최근 편지부터** 보여 준다 (US-16). 정렬은 `created_at DESC, id DESC`
- **편지가 없는 포켓몬도 `200 OK`다.** `letterCount = 0`, 빈 `decorations` → FE는 **빈 트리를 보여 주고 안내 문구는 두지 않는다**. 편지 쓰기 버튼은 그대로 둔다 (MR-10, 2026-12-16 #289, 이전: "아직 지라치 트리가 없어요. 첫 편지를 보내 보세요" 문구). 없는 도감 번호면 `404 POKEMON_NOT_FOUND`
- **내용은 이 응답에 없다.** 공개 후에는 장식을 눌러 아래 "편지 열기"로 읽는다
- `mine`: 로그인한 사람이 쓴 편지면 `true`. 비로그인이면 항상 `false`
- `locked`는 공개 시각과 관계없이 작성자가 나만 보기이고 조회자가 작성자가 아닐 때만 `true`다. 쓰기 응답의 `letter`에도 포함한다. 닉네임과 볼은 그대로 보이며 편지 수, 트리 목록, 인기 순위, 답장, 신고와 자동 숨김에는 영향이 없다.
- **`me`: 로그인했을 때만 넣고, 비로그인이면 필드째 뺀다.** 쓰기 전에 한도를 알려 주기 위한 칸이다 (2026-12-04 결정)
  - **구간:** 한도는 3시간 구간마다 새로 센다. 구간은 0·3·6·9·12·15·18·21시(KST)에 시작한다 (2026-12-16 변경 #272, 이전: 0·6·12·18시 6시간 구간 #174, 그 전: KST 자정 기준 하루). 인기 순위와 같은 구간이다
  - `limit`(3), `sentInWindow`: 이번 구간에 보낸 공용 편지 수. 숨긴 편지도 센다(한도는 보낸 횟수다)
  - `sentToThisPokemonInWindow`: 이번 구간에 이 포켓몬에게 이미 보냈는지
  - `windowEndsAt`: 이번 구간이 끝나는(한도가 다시 채워지는) 시각. FE가 "18시에 다시 보낼 수 있어요"처럼 안내한다
  - `replyReserved`: 이 포켓몬의 답장이 이미 예약됐는지(숨기지 않은 편지가 있음). 공개 전 답장은 서프라이즈라 FE는 화면에 알리지 않는다 (US-14 E3, 2026-12-16 #310)
  - `nicknameRequired`: 닉네임이 없는 계정이면 `true` → FE가 닉네임 정하기로 보낸다 (POL-PUB-03)
  - FE는 `sentInWindow >= limit`이거나 `sentToThisPokemonInWindow`면 "편지 쓰기" 버튼을 막고 이유를 보여 준다 (US-14 E1·E2)
- 이 응답은 로그인 여부에 따라 달라지므로 공유 캐시에 두지 않는다

### `GET /pokemon-trees/{dexNo}/letters/{letterId}` — 편지 열기 (공개 후, 나만 보기는 작성자만)

```json
{ "letterId": 9001, "nickname": "하늘", "content": "지라치야 메리 크리스마스!", "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." }, "mine": true, "createdAt": "2026-12-19T21:14:00+09:00" }
```
아래 순서로 검사한다 (POL-PUB-06, 14). **BREAKING CHANGE (#365)** 공개 시각 이후에도 기본적으로 작성자만 읽을 수 있다.

1. 2026-12-25 00:00 KST 전에는 작성자도 `403 NOT_REVEALED`.
2. 없거나 숨긴 편지, 탈퇴 유예 중인 작성자의 편지, 다른 트리의 편지면 `404 LETTER_NOT_FOUND`.
3. 나만 보기 편지라면 비로그인과 다른 회원에게 내용 없이 `403 LETTER_PRIVATE`. 작성자가 공개를 선택하면 누구나 읽을 수 있다.

### `GET /me/public-letters` — 내가 보낸 포켓몬 편지 (로그인, 공개 후) · #406

쿼리: `page` (0부터, 기본 0), 페이지당 10통. `Cache-Control: no-store`
```json
{
  "letters": [
    {
      "letterId": 9001,
      "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://.../385.png", "shinyImageUrl": "https://.../shiny/385.png" },
      "content": "지라치야 메리 크리스마스!",
      "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." },
      "createdAt": "2026-12-19T21:14:00+09:00"
    }
  ],
  "page": { "number": 0, "size": 10, "totalPages": 3 }
}
```
- 로그인한 사람이 쓴 포켓몬 편지만, 최근 것부터(`createdAt DESC, letterId DESC`) 준다. 편지가 없으면 `letters: []`, `totalPages: 0`
- 숨긴 편지는 넣지 않는다. 편지 열기가 숨긴 편지를 작성자에게도 `404`로 주는 것과 같다
- 나만 보기 설정(POL-PUB-14)과 상관없이 모두 넣는다. 작성자 본인이기 때문이다
- 보낸 사람 닉네임은 없다. 계정 닉네임이라 `GET /me`의 `nickname`과 같다 (MR-01)
- 에러: `400 INVALID_INPUT`(`page` 음수), `401 UNAUTHORIZED`(비로그인 또는 탈퇴 계정의 남은 세션), `403 NOT_REVEALED`(2026-12-25 00:00 KST 전, 편지 열기와 같음)

### `POST /pokemon-trees/{dexNo}/letters` — 편지 쓰기 (로그인, CSRF)

요청
```json
{ "requestId": "5c1d6a0e-2f1b-4e8a-9a63-0d7c2b1e4f90", "content": "지라치야 메리 크리스마스!", "ballId": 4, "allowMasking": false }
```
응답 `201 Created` (처음 저장) · `200 OK` (같은 `requestId` 재요청)
```json
{
  "letter": { "letterId": 9001, "nickname": "하늘", "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." }, "mine": true, "locked": false, "createdAt": "2026-12-19T21:14:00+09:00" },
  "me": { "limit": 3, "sentInWindow": 2, "sentToThisPokemonInWindow": true, "windowEndsAt": "2026-12-20T00:00:00+09:00", "replyReserved": true, "nicknameRequired": false }
}
```
- 닉네임 칸은 없다. 계정 닉네임으로 보낸다 (MR-01). 포켓몬도 고르지 않는다 (트리가 곧 받는 포켓몬, MR-02)
- `requestId`, `allowMasking`, `content` 검증은 개인 트리 메시지 보내기와 같다 (#81, POL-PUB-10, 11)
- **처리 순서** (TD-16)
  1. 로그인·CSRF → 입력 검증 → 닉네임 확인 → 볼·포켓몬 확인 → 욕설 필터
  2. **같은 사람의 같은 `requestId`가 이미 있으면 `200 OK`로 처음 저장한 편지를 돌려준다** (한도를 세지 않는다)
  3. 구간 한도 확인 → 저장
- 같은 사람이 동시에 두 통을 보내 한도를 넘지 않도록, 한도 확인과 저장은 그 사용자 행을 잠근 뒤(`SELECT ... FOR UPDATE`) 한다
- 에러
  | HTTP | code | 상황 |
  |---|---|---|
  | 401 | `UNAUTHORIZED` | 로그인 안 함 → FE는 로그인 후 이 화면으로 돌아온다 (US-14) |
  | 409 | `NICKNAME_REQUIRED` | 닉네임이 없는 계정 (POL-PUB-03) |
  | 409 | `LETTER_LIMIT` | 이번 구간에 3통을 이미 보냄 ("편지를 모두 보냈어요. 18시에 다시 보낼 수 있어요", 시각은 `windowEndsAt`) |
  | 409 | `POKEMON_LETTER_LIMIT` | 이번 구간에 이 포켓몬에게 이미 보냄 ("지라치에게는 18시에 다시 보낼 수 있어요") |
  | 403 | `LETTERS_CLOSED` | 1/31 이후 읽기 전용 (US-09) |
  | 409 | `REPLY_NOT_READY` | 고유 답장과 공통 문구가 모두 없어 아직 열 수 없음 (6장) |
| 404 | `POKEMON_NOT_FOUND` / `BALL_NOT_FOUND` | 없는 도감 번호, 활성 볼이 아님 |
  | 422 | `INAPPROPRIATE_CONTENT` | 개인 트리와 같다 |
- 12/25 이후에 보내면 편지는 바로 공개되고, 처음 보낸 포켓몬이면 답장도 바로 트리 주인의 트리에 달린다 (MR-05)

### 내 트리의 답장 — `GET /trees/{treeId}`의 `replies` (트리 주인)

[3장 트리 보기](#get-treestreeid--트리-보기-누구나)의 `replies` 항목 형태다.

```json
"replies": [
  { "dexNo": 385, "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://...", "shinyImageUrl": "https://..." }, "ball": { "ballId": 4, "name": "몬스터볼", "imageUrl": "https://..." }, "opened": false, "ready": false, "repliedAt": "2026-12-25T00:00:00+09:00" }
]
```
- 트리 주인에게만 넣고 방문자 응답에는 필드째 뺀다 (POL-PUB-08). 페이지 없이 전부, `repliedAt` 오름차순
- **공개 전에는 빈 배열이다.** 공개 후에는 숨기지 않은 편지를 1통 이상 보낸 포켓몬마다 1개다 (POL-PUB-07)
- `repliedAt` = max(공개 시각, 그 포켓몬에게 보낸 숨기지 않은 편지 중 가장 이른 시각)
- **`ball`은 항상 몬스터볼이다** (2026-12-04 결정). 대체 팩이면 일반 크리스마스 볼로 바꿔 준다
- `opened`: 트리 주인이 이 답장을 열었는지(`reply_openings`에 있는지)
- `ready` (#380)는 고유 답장이나 공통 문구가 있으면 `true`다. 요청마다 다시 계산한다. `false`여도 장식과 기존 `opened`는 유지한다. 이때 화면은 열기 요청 없이 쓰는 중으로 안내한다.
- 답장 문구는 이 응답에 없다. 아래 "답장 열기"로 받는다
- FE는 친구 편지 장식과 **같은 모양**으로 트리에 섞어 달고, 보낸 사람 자리에 `pokemon.name`을 보여 준다 (MR-03)

### `POST /trees/{treeId}/replies/{dexNo}/open` — 답장 열기 (트리 주인, CSRF, 공개 후)

트리 주인이 답장 장식을 **하나씩 눌러** 연다 (2026-12-04 결정). 열면 그 포켓몬이 트리 옆을 걷기 시작한다 (POL-CMP-08).

응답 `200 OK`
```json
{ "dexNo": 385, "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://...", "shinyImageUrl": "https://..." }, "text": "하늘, 편지 고마워! 소원 하나를 꼭 이뤄 줄게. — 지라치", "repliedAt": "2026-12-25T00:00:00+09:00", "openedAt": "2026-12-25T00:03:10+09:00" }
```
- 처음 열면 `reply_openings`에 (사용자, 도감 번호, 시각)을 적는다. **다시 열어도 같은 응답이고 `openedAt`은 처음 연 시각 그대로다** (같은 요청을 여러 번 보내도 결과가 같다). 다시 읽을 때도 이 API를 쓴다
- `text`: `reply_texts`에서 이 포켓몬의 고유 답장, 없으면 공통 문구. 문구 안의 `{nickname}`은 트리 주인 닉네임, `{pokemon}`은 포켓몬 이름으로 바꾼다. 볼 때마다 현재 문구를 쓴다 (POL-PUB-09)
- 확인 순서는 `404 TREE_NOT_FOUND` → `403 FORBIDDEN` → `403 NOT_REVEALED` → `404 REPLY_NOT_FOUND` (숨겨진 답장 포함) → `409 REPLY_NOT_READY`다.
- 열 때 문구를 다시 확인한다. 두 문구가 모두 없으면 이미 연 답장도 `409`를 반환한다. 답장 내용은 보내지 않고 열람 기록은 추가하거나 변경하지 않는다. 처음 열지 못한 포켓몬은 `companions`에도 추가되지 않는다.
- 트리 주인은 답장을 지울 수 없다. 삭제 API가 없다 (POL-PUB-07)

### 트리 옆 포켓몬 — `GET /trees/{treeId}`의 `companions` (누구나) · P1 · 구현 (#110, #364)

```json
"companions": [ { "dexNo": 385, "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://...", "shinyImageUrl": "https://..." } } ]
```
- 트리 주인이 연 답장 중 지금 숨겨지지 않은 답장의 포켓몬 전체, `openedAt` 오름차순, 같은 시각이면 도감 번호 순 (POL-CMP-08~12)
- 공개 전이거나 연 답장이 없으면 빈 배열이다. 방문자 비공개 응답(편지 수를 숨긴 트리)에도 같은 값이 있다
- 6마리 무작위와 이로치(한 마리당 2%)는 FE가 새로고침마다 뽑는다. 서버는 무작위를 하지 않는다
- 걷기 연출은 FE #400에서 붙였다 (2026-12-04 결정 #96에서는 출시 후로 미뤘었다)

### `POST /public-letters/{letterId}/reports` — 공용 편지 신고 (로그인, CSRF)

요청 본문 없음 (사유를 받지 않는다, TD-17). 응답 `204 No Content`
- **같은 사람이 다시 신고해도 `204`다.** 새로 저장하지 않고 1건으로 센다. FE는 누를 때마다 "신고했어요"를 보여 준다 (2026-12-04 결정). 응답에 "이미 신고함" 여부를 넣지 않는다
- **자기 편지도 신고할 수 있다** (2026-12-04 결정)
- 공개 전에도 신고할 수 있다. 닉네임만 보고 판단한다 (US-16 E3)
- 신고를 저장한 뒤 그 편지의 신고가 5건 이상이고 운영자 확인(`reviewed_at`)이 없으면 숨긴다 (POL-RPT-02, 03)
- 비로그인 `401 UNAUTHORIZED` → FE는 로그인으로 안내한다 (POL-RPT-01). 숨긴 편지나 없는 편지면 `404 LETTER_NOT_FOUND`
- 유나이트 편지 신고는 같은 형태로 `POST /unite-letters/{letterId}/reports`다 (#97)

### `GET /landing` — 랜딩 인기 트리 (누구나)

```json
{ "popular": { "pokemon": { "dexNo": 385, "name": "지라치", "imageUrl": "https://...", "shinyImageUrl": "https://..." }, "letterCount": 12, "basis": "RECENT", "from": "2026-12-19T09:00:00+09:00", "to": "2026-12-19T12:00:00+09:00" } }
```
- `basis`: `RECENT`(방금 끝난 3시간 구간에서 가장 많이 받음, `letterCount`는 그 구간 편지 수) 또는 `ALL_TIME`(3시간 동안 편지가 없어 누적 1등, `from`·`to`는 `null`) (POL-LND-01, 02)
- 트리가 하나도 없으면 `{ "popular": null }` → FE가 **빈 트리만** 보여 주고 안내 문구는 두지 않는다 (2026-12-15 #204, 이전: "아직 포켓몬 트리가 없어요…" 문구, MR-14 폐지)
- 3시간마다(0·3·6·9·12·15·18·21시 KST, 편지 한도와 같은 구간) 한 번 세어 다음 구간까지 고정한다. 집계 뒤 숨김은 다음 집계에 반영한다. 편지 수가 같으면 누적 편지 수가 많은 쪽, 그래도 같으면(공동 1등) 요청마다 무작위로 하나. 집계는 서버 메모리에 두고 구간이 바뀐 뒤 첫 요청 때 한다
- **구현했다** (#117, #199). FE는 이 응답의 포켓몬을 트리 바닥을 걷는 그림으로, 그 포켓몬 트리의 가장 최근 편지 묶음(`letterCount % 10`통, 10의 배수면 10통)을 볼 장식으로 보여 준다. **트리로 이동하는 버튼은 없다** (2026-12-15 #203, 이전: "○○ 트리 보러 가기")

## 7. 유나이트 작별 트리

> 2026-12-04 계약 확정 (#97). 근거: [결정 기록 TD-17~23·29~31](../planning/mvp-reset/decisions-2026-12-03.md), 표는 [ERD](../product/erd.md)의 `unite_characters`, `unite_letters`, `unite_letter_reports`

### 공통 규칙

- **트리는 하나다.** 트리 번호가 없다. 주소는 `/unite-tree`로 고정이고 트리 자체는 저장하지 않는다 (TD-23)
- **로그인 없이 쓴다** (POL-UNI-01). 그래서 `mine`(내 편지) 표시가 없다
- **볼이 없다.** 장식은 주력 포켓몬 얼굴 **우표**다. FE가 우표 모양으로 가공한다 (TD-22)
- **`uniteCharacter` 객체:** 유나이트 포켓몬. 이미지 주소는 저장하지 않고 서버가 `slug`로 만든다 (TD-22)
  ```json
  { "uniteCharacterId": 35900, "dexNo": 359, "name": "앱솔", "slug": "absol", "imageUrl": "/unite/full/absol.webp", "stampImageUrl": "/unite/stamp/absol.webp" }
  ```
  - `imageUrl`: 전신 — 포켓몬 선택 화면, 열린 편지
  - `stampImageUrl`: 얼굴 확대 — 트리의 우표 장식
  - 대체 팩이면 오너먼트 이름과 이미지로 바꿔 준다 (POL-UNI-05). 이미지를 못 불러오면 FE는 기본 오너먼트를 보여 준다 (POL-IP-03)
- **공개:** 12/25 00:00 KST(`revealAt`, 다른 트리와 같음) 전에는 닉네임과 우표만 보이고 내용은 숨긴다. 공개 후 도착한 편지는 바로 공개된다 (POL-UNI-04)
- **접수 마감:** 2027-03-23 09:00 KST(`uniteCloseAt`). 1/31 읽기 전용은 유나이트에 적용하지 않는다 (MR-19)
- **세지 않는 편지:** 숨긴 편지(`hidden`)는 목록·편지 수 어디에도 넣지 않는다

### `GET /unite-characters` — 유나이트 포켓몬 목록 (누구나)

포켓몬 선택 화면(F-UNI-03)이 한 번 받아 FE에서 검색한다.

```json
{ "characters": [ { "uniteCharacterId": 35900, "dexNo": 359, "name": "앱솔", "slug": "absol", "imageUrl": "/unite/full/absol.webp", "stampImageUrl": "/unite/stamp/absol.webp" } ] }
```
- 활성(`active`) 포켓몬만, `sort_order` 순. 많아야 약 80개라 페이지 없이 전부 준다
- `Cache-Control: public, max-age=86400` + `ETag` (`GET /characters`와 같음)

### `GET /unite-tree` — 유나이트 트리 보기 (누구나)

쿼리: `page` (0부터, 기본 0), `size` (기본 20, 1~50)

```json
{
  "revealed": false,
  "acceptingLetters": true,
  "closeAt": "2027-03-23T09:00:00+09:00",
  "letterCount": 1204,
  "decorations": [
    { "letterId": 501, "nickname": "유나이트3년차", "uniteCharacter": { "uniteCharacterId": 35900, "dexNo": 359, "name": "앱솔", "slug": "absol", "imageUrl": "/unite/full/absol.webp", "stampImageUrl": "/unite/stamp/absol.webp" }, "createdAt": "2026-12-19T21:14:00+09:00" }
  ],
  "page": { "number": 0, "size": 20, "totalPages": 61 }
}
```
- **한 페이지 크기는 화면 디자인에서 정하고 `size`로 요청한다** (2026-12-04 결정). 범위 밖이면 `400 INVALID_INPUT` (`fields.size`)
- 최근 편지부터 (`created_at DESC, id DESC`)
- **내용은 이 응답에 없다.** 우표(주력 포켓몬)는 공개 전에도 보인다 (TD-22). 공개 후에는 우표를 눌러 아래 "편지 열기"로 읽는다
- `acceptingLetters`: 마감 전이면 `true`. `false`면 FE가 "편지 남기기"를 숨기고 읽기만 한다 (F-UNI-05)
- 같은 요청에 같은 응답이라 짧게 캐시할 수 있다 (예: `max-age=5`)

### `GET /unite-tree/letters/{letterId}` — 편지 열기 (누구나, 공개 후)

```json
{ "letterId": 501, "nickname": "유나이트3년차", "content": "3년 동안 고마웠어.", "uniteCharacter": { "uniteCharacterId": 35900, "dexNo": 359, "name": "앱솔", "slug": "absol", "imageUrl": "/unite/full/absol.webp", "stampImageUrl": "/unite/stamp/absol.webp" }, "createdAt": "2026-12-19T21:14:00+09:00" }
```
- 공개 전 `403 NOT_REVEALED`. 숨긴 편지나 없는 편지면 `404 LETTER_NOT_FOUND`
- FE는 편지지에 전신 이미지(`imageUrl`)를 보여 준다

### `POST /unite-tree/letters` — 작별 편지 쓰기 (누구나)

요청
```json
{ "requestId": "8e2a1c4b-7d3f-4a90-b1e6-5c0d9f2a3b17", "nickname": "유나이트3년차", "content": "3년 동안 고마웠어.", "uniteCharacterId": 35900, "allowMasking": false }
```
응답 `201 Created` (처음 저장) · `200 OK` (같은 `requestId` 재요청) — 위 트리 보기의 `decorations` 항목 하나와 같은 모양

- 볼이 없다 (TD-22). 로그인이 없어 **CSRF 대상이 아니다** (익명 개인 트리 메시지와 같음, POL-ABU-04)
- 검증: `nickname` 1~10자, `content` 1~500자 (공통 글자 수 기준), `uniteCharacterId` 필수(활성 유나이트 포켓몬, 아니면 `404 UNITE_CHARACTER_NOT_FOUND`)
- **닉네임**
  - 욕설·음담패설은 개인 트리 메시지 닉네임처럼 **가린다** (`allowMasking`, POL-FLT-02·07)
  - **운영자 사칭 단어**("운영자", "관리자", "포케레터", "PokéLetter", "admin" 등)가 있으면 가리지 않고 **`400 INAPPROPRIATE_NICKNAME`으로 거절한다** (2026-12-04 TD-30). 누구나 읽는 트리 하나라 공지를 사칭한 글을 막는다. 감지된 단어는 응답에 넣지 않는다
- **`requestId`:** 표 전체에서 하나다(`UNIQUE (request_id)`). 같은 번호가 다시 오면 저장하지 않고 `200 OK`로 처음 저장한 편지를 돌려준다. 그 밖의 규칙은 개인 트리 메시지와 같다 (#81)
- **서버 도배 방지:** 개인 트리 메시지와 같은 **IP 기준 1분 5회, 1시간 30회**, 넘으면 `429 TOO_MANY_REQUESTS` + `Retry-After` (2026-12-04 TD-29, POL-ABU-01·02). 카운터는 개인 트리 메시지와 따로 센다. IP는 메모리에서만 쓴다. 화면의 5분 대기(POL-UNI-03)는 그대로 둔다
- **처리 순서:** IP 제한 → 입력 검증 → 같은 `requestId` 확인(있으면 `200`) → 마감 확인 → 닉네임·내용 필터 → 저장
- 에러
  | HTTP | code | 상황 |
  |---|---|---|
  | 400 | `INVALID_INPUT` | 길이, 필수값, `requestId` 형식 |
  | 400 | `INAPPROPRIATE_NICKNAME` | 닉네임에 운영자 사칭 단어 |
  | 422 | `INAPPROPRIATE_CONTENT` | 욕설이 있고 `allowMasking=false` |
  | 403 | `LETTERS_CLOSED` | 2027-03-23 09:00 KST 이후 |
  | 404 | `UNITE_CHARACTER_NOT_FOUND` | 활성 유나이트 포켓몬이 아님 |
  | 429 | `TOO_MANY_REQUESTS` | IP 제한 초과 |

### `POST /unite-letters/{letterId}/reports` — 유나이트 편지 신고 (로그인, CSRF)

[공용 편지 신고](#post-public-lettersletteridreports--공용-편지-신고-로그인-csrf)와 같다. 로그인한 회원만, 본문 없음, 다시 신고해도 `204`, 5건이면 자동 숨김(`reviewed_at`이 없을 때), 비로그인 `401`, 숨긴 편지나 없는 편지 `404 LETTER_NOT_FOUND` (TD-17·18·28)

---

## 권한 요약

| 엔드포인트 | 누구나 | 로그인 | 트리 주인 | 공개 후만 |
|---|---|---|---|---|
| `GET /config` | ✓ | | | |
| `PATCH /me/settings` | | ✓ | | |
| `GET /me` | | ✓ | | |
| `POST /auth/logout`, `DELETE /me` | | ✓ | | |
| `POST /trees` | | ✓ | | |
| `GET /trees/{id}` (`replies`는 트리 주인만) | ✓ | | | |
| ~~`PUT /trees/{id}/companions`~~ (2026-12-03 삭제) | | | | |
| `POST /trees/{id}/messages` | ✓ | | | |
| `GET /trees/{id}/messages`, `.../{messageId}` | | | ✓ | ✓ |
| `DELETE /trees/{id}/messages/{messageId}` | | | ✓ | |
| `GET /me/public-letters` | | ✓ | | ✓ |
| `GET /pokemon-trees`, `GET /pokemon-trees/popular`, `GET /pokemon-trees/{dexNo}`, `GET /landing` | ✓ | | | |
| `GET /pokemon-trees/{dexNo}/letters/{letterId}` | 공개 선택한 편지만 | | | ✓ |
| `POST /pokemon-trees/{dexNo}/letters`, `POST /public-letters/{id}/reports` | | ✓ | | |
| `POST /trees/{id}/replies/{dexNo}/open` | | | ✓ | ✓ |
| `GET /unite-characters`, `GET /unite-tree`, `POST /unite-tree/letters` | ✓ | | | |
| `GET /unite-tree/letters/{letterId}` | ✓ | | | ✓ |
| `POST /unite-letters/{id}/reports` | | ✓ | | |
| `GET /characters` | ✓ | | | |
| `GET /balls` | ✓ | | | |
| `GET /trees/{id}/collection` | | | ✓ | ✓ |
| `GET /actuator/health` (경로는 `/api` 밖) | ✓ | | | |

## 보안 구현 메모

- `SecurityConfig`: API 문서(`/v3/api-docs/**`, `/swagger-ui.html`, `/swagger-ui/**`, 운영에서는 꺼져 있음), `/error`, `/api/v1/config`, `GET /api/v1/trees/*`, `POST /api/v1/trees/*/messages`, `GET /api/v1/characters`, `GET /api/v1/balls`, `GET /api/v1/pokemon-trees/**`, `GET /api/v1/landing`, `GET /api/v1/unite-characters`, `GET /api/v1/unite-tree/**`, `POST /api/v1/unite-tree/letters`, `GET /t/*`, OAuth 경로, 헬스 체크만 `permitAll`. 나머지는 인증 필요
- 트리 주인 확인은 컨트롤러가 아니라 서비스 계층에서 `tree.owner_id == 로그인 사용자`로 한다
- 공개 여부 확인(`now >= revealAt`)도 서비스 계층에서 하고, 테스트에서 시각을 바꿀 수 있도록 `Clock`을 주입한다
- `SecurityConfig`는 CSRF를 켠 상태다(`csrf.spa()`). SPA는 `XSRF-TOKEN` 쿠키 값을 `X-XSRF-TOKEN` 헤더로 보낸다. 익명 작성(`POST /api/v1/trees/*/messages`, `POST /api/v1/unite-tree/letters`)만 CSRF 대상에서 뺀다 (POL-ABU-04)
