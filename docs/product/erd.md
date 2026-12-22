# ERD

> 버전 1.12 · 2026-12-16 · 상태: **확정** (구현 중 바뀌는 내용은 새 버전으로 기록)
> 2026-11-20 개정 (#38): 숨김 랜덤을 없애고 선택기의 랜덤 선택 버튼으로 바꿈, 선택 확인 창, 이로치 2%, 공개 전 이로치 볼 반짝임, 공개 후 트리에 포켓몬 표시
> 2026-11-20 개정 (#44): 키우미집 컨셉. 메시지와 함께 포켓몬을 고르는 것은 트리 주인에게 맡기는 것이고, 트리 주인은 트리 주변에 함께 지낼 포켓몬을 최대 6마리 배치한다 (걸어 다님, 이로치 2%)
> 2026-12-02 개정 (#80): 이로치 주소는 저장하지 않고 일반 스프라이트 주소에서 만든다(`shinyImageUrl`은 항상 문자열). 이로치 그림이 없는 폼은 0개(2026-12-02 확인). `characters.shiny_image_url` 계획을 없애고 마이그레이션 번호를 실제 파일에 맞춤
> 2026-12-02 개정 (#81): `messages.request_id`(중복 저장 방지 번호)와 UNIQUE (`tree_id`, `request_id`) 추가 계획. 계획 마이그레이션 V3에 함께 묶음
> 2026-12-03 개정 (#89, 테이블 검토 [TD-*](../planning/mvp-reset/decisions-2026-12-03.md)): **계획** `public_letters`(공용 편지), `reply_openings`(답장을 연 기록), `users.withdrawn_at`(탈퇴 7일 유예) 추가. 함께 지낼 포켓몬을 없애 `tree_companions` 계획 삭제. 공용 트리·답장·랜딩 순위는 표 없이 계산. `del_yn`은 두지 않음. 시각은 KST로 저장. 마이그레이션은 별도 `[db]` 이슈에서 한다
> 2026-12-03 개정 (#91): 탈퇴 7일 뒤 실제 삭제는 **계정 행만 지우고 나머지는 FK `ON DELETE CASCADE`로 함께 지운다**로 확정(`public_letters.author_id`, `reply_openings.user_id`). 트리·메시지와 같은 규칙. `public_letters.ball_id`도 FK → `balls.id`로 확정. `trees` 표 깨짐과 다이어그램의 UK 표기 수정
> 2026-12-03 개정 (#93): 유나이트 편지는 볼 대신 주력 포켓몬 얼굴 우표로 트리에 보여 `unite_letters.ball_id`를 두지 않음. 유나이트 이미지는 포켓몬마다 전신·우표 2장이고 `unite_characters.slug`(영어 이름)로 주소를 만든다. **계획** 신고 표 `public_letter_reports`·`unite_letter_reports`, 유나이트 편지 `unite_letters`, 유나이트 포켓몬 목록 `unite_characters`, 편지의 운영자 확인 칸 `reviewed_at` 추가. 근거: [TD-17~22](../planning/mvp-reset/decisions-2026-12-03.md)
> 2026-12-04 개정 (#96): **계획** 답장 문구 표 `reply_texts` 추가(공통 문구 + 포켓몬별 고유 답장, 운영자가 SQL로 추가). 근거: [TD-24](../planning/mvp-reset/decisions-2026-12-03.md)
> 2026-12-04 개정 (#98, #99, #126): V3 마이그레이션 적용(`V3__add_message_shiny_and_request_id.sql`). 시각 KST 저장 설정 적용
> 2026-12-04 개정 (#102): V4 마이그레이션 적용(`users.withdrawn_at`, `public_letters`, `reply_openings`, `reply_texts`와 공통 문구, `public_letter_reports`). 유나이트 표(`unite_*`)는 V5에서
> 2026-12-04 개정 (#103): V5 마이그레이션 적용(`unite_characters`, `unite_letters`, `unite_letter_reports`). `slug` 형식 CHECK 추가. 유나이트 서버 IP 제한(TD-29) 반영
> 2026-12-04 개정: 다이어그램 칸 설명에 남아 있던 "계획" 표기 제거 (V4·V5 적용 완료)
> 2026-12-16 개정 (#300, **스키마 변경 없음**): 마이그레이션 V1~V5·코드와 대조. 표·칸·제약·인덱스는 모두 일치했다. 한도 용어를 "하루"에서 "3시간 구간"으로(#272), 유나이트 목록은 이미지 폴더의 파일 이름으로 정해졌음(#118), 시드는 `seed` 프로필(`SeedRunner`), 랜딩 순위는 서버 메모리에 구간마다 고정(#286 인기 포켓몬 포함), 피카츄는 암컷 그림(#264)을 반영
>
> 2026-12-16 개정 (#327): 화면과 문서의 "메시지"를 "편지"로 통일. 코드·API·DB의 message는 그대로다. 링크 미리보기 제목은 서버가 아직 "메시지"를 쓴다
> 근거: [기능 정의서](features.md), [정책 정의서](policies.md) · DBMS: **MySQL 8.0.16 이상** (운영은 배포 인프라 제공, 로컬·테스트는 MySQL 8.4 LTS). 2026-11-19 PostgreSQL에서 전환 (#33)

## 다이어그램

```mermaid
erDiagram
    users ||--o| trees : "owns (1인 1트리)"
    trees ||--o{ messages : "receives"
    characters ||--o{ messages : "gifted as"
    balls ||--o{ messages : "decorated with"
    users ||--o{ public_letters : "writes"
    balls ||--o{ public_letters : "decorated with"
    users ||--o{ reply_openings : "opened reply"
    public_letters ||--o{ public_letter_reports : "reported"
    users ||--o{ public_letter_reports : "reports"
    unite_characters ||--o{ unite_letters : "main pokemon"
    unite_letters ||--o{ unite_letter_reports : "reported"
    users ||--o{ unite_letter_reports : "reports"

    users {
        bigint id PK
        varchar provider "KAKAO | GOOGLE | NAVER"
        varchar provider_user_id
        varchar nickname "1~10자, 트리 만들 때 정함, 변경 불가, 중복 허용"
        boolean pokemon_letters_private "NULL 미선택, TRUE 나만 보기, FALSE 공개"
        datetime withdrawn_at "탈퇴 신청 시각, NULL이면 정상"
        datetime created_at "KST"
    }
    trees {
        bigint id PK
        varchar public_id UK "공유 URL용 10자"
        bigint owner_id FK,UK
        datetime created_at "KST"
    }
    messages {
        bigint id PK
        bigint tree_id FK "UK(tree_id, request_id) 복합"
        char request_id "중복 저장 방지 번호(UUID), UK(tree_id, request_id) 복합"
        varchar nickname "1~10자, 마스킹 후"
        varchar content "1~500자, 마스킹 후"
        int character_id FK
        boolean shiny "이로치 당첨"
        int ball_id FK
        datetime created_at "KST"
    }
    public_letters {
        bigint id PK
        bigint author_id FK "users.id, CASCADE, UK(author_id, request_id) 복합"
        int dex_no "기본 종 (리전폼·이로치 묶음)"
        varchar content "1~500자, 마스킹 후"
        int ball_id FK
        char request_id "중복 저장 방지 번호(UUID), UK(author_id, request_id) 복합"
        boolean hidden "신고 5건 자동 또는 운영자"
        datetime reviewed_at "운영자 확인 시각, 이후 자동 숨김 안 함"
        datetime created_at "KST"
    }
    unite_letters {
        bigint id PK "익명"
        char request_id UK "중복 저장 방지 번호(UUID)"
        varchar nickname "1~10자, 마스킹 후, 매번 입력"
        varchar content "1~500자, 마스킹 후"
        int unite_character_id FK "주력 포켓몬, 트리에서 우표로 보임"
        boolean hidden "신고 5건 자동 또는 운영자"
        datetime reviewed_at "운영자 확인 시각"
        datetime created_at "KST"
    }
    unite_characters {
        int id PK "도감 번호 x 100 + 폼 번호"
        int dex_no
        varchar form "base | alola | galar | mega-x 등"
        varchar name_ko
        varchar slug UK "영어 이름, 이미지 파일 이름 (absol)"
        int sort_order
        boolean active
    }
    public_letter_reports {
        bigint public_letter_id PK,FK "CASCADE"
        bigint reporter_id PK,FK "users.id, CASCADE"
        datetime created_at "KST"
    }
    unite_letter_reports {
        bigint unite_letter_id PK,FK "CASCADE"
        bigint reporter_id PK,FK "users.id, CASCADE"
        datetime created_at "KST"
    }
    reply_texts {
        bigint id PK
        int dex_no UK "NULL이면 공통 문구"
        varchar text "답장 문구, {nickname} {pokemon} 치환"
        datetime updated_at "KST"
    }
    reply_openings {
        bigint user_id PK,FK "users.id CASCADE"
        int dex_no PK
        datetime opened_at "KST"
    }
    characters {
        int id PK
        varchar pack "pokemon"
        int dex_no
        varchar form "base | alola | galar | hisui | paldea(-접미사)"
        varchar name_ko
        smallint generation "1~9, 폼 기준"
        varchar type1
        varchar type2 "nullable"
        varchar image_url
        int sort_order
        boolean active
    }
    balls {
        int id PK "PokéAPI 아이템 id"
        varchar item_key UK "poke-ball 등"
        varchar name_ko
        varchar image_url
        int sort_order
        boolean active
    }
```

## 테이블 상세

- **시각은 KST로 저장한다** (2026-12-03 TD-13, 이전: UTC). DB(`default-time-zone='+09:00'`)·JVM·서버를 모두 `Asia/Seoul`로 맞춘다. 설정: compose의 MySQL·app `TZ`(#99), 앱 `hibernate.jdbc.time_zone`과 `preferred_instant_jdbc_type: TIMESTAMP`(#126). Hibernate 6부터 `Instant`는 이 설정이 없으면 `time_zone`을 무시하고 UTC로 저장한다. V1 마이그레이션 주석의 "UTC로 저장"은 병합된 파일이라 고치지 않았다
- **탈퇴 7일 뒤 실제 삭제는 `users` 행 하나만 지운다** (2026-12-03 결정 #91). 그 사람에게 딸린 행(`trees` → `messages`, `public_letters`, `reply_openings`)은 모두 FK `ON DELETE CASCADE`로 DB가 함께 지운다. 사용자에게 딸린 표를 새로 만들면 같은 방식으로 연결해 삭제 누락을 막는다. 이유: 트리·편지가 V1부터 이 방식이라 규칙이 하나가 되고, 삭제 작업 코드에 표를 빠뜨려 개인정보가 남는 일을 막는다
- **삭제 표시 칸(`del_yn`)을 두지 않는다** (TD-11). 지우는 것은 행 삭제이고, 되돌릴 필요가 있는 곳에만 상태 칸을 둔다: `users.withdrawn_at`(탈퇴 7일 안 복구), `public_letters.hidden`(신고 숨김 되돌림)

### users — 트리 주인 계정

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `bigint` | PK, AUTO_INCREMENT | |
| provider | `varchar(10)` | NOT NULL, CHECK (`KAKAO`,`GOOGLE`,`NAVER`) | POL-ACC-04 |
| provider_user_id | `varchar(255)` | NOT NULL, **utf8mb4_bin** (대소문자 구분) | 제공자 고유 ID. 로그에 남기지 않음 (POL-PRV-05) |
| nickname | `varchar(10)` | NULL, CHECK (공백만 불가) | 트리 주인 닉네임. 로그인 직후에는 없고 트리를 만들 때 한 번 정한다. 바꿀 수 없다. 필터(욕설, 운영자 사칭 단어)를 통과한 값만 저장 (POL-TRE-02, POL-FLT-06). **UNIQUE를 걸지 않는다**: 닉네임은 겹쳐도 되고 사람은 `id`와 (`provider`, `provider_user_id`)로 구분한다 (TD-15). V2 (#58) |
| pokemon_letters_private | `boolean` | NULL, 기본값 지정 없음 | 미선택(NULL)은 나만 보기로 처리한다. TRUE는 나만 보기 선택, FALSE는 공개 선택이다 (V7, POL-PUB-14) |
| withdrawn_at | `datetime(6)` | NULL | (TD-10, V4) 탈퇴 신청 시각. NULL이면 정상, 값이 있으면 7일 유예 중이라 없는 사람처럼 숨긴다. 7일 안에 로그인하면 NULL로 되돌린다. 하루 한 번 도는 작업이 7일 지난 계정을 실제 삭제한다 (POL-PRV-03) |
| created_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)`, KST | |

- UNIQUE (`provider`, `provider_user_id`)
- 이메일·이름 등 제공자에게서 받는 정보는 컬럼 자체가 없다 (POL-PRV-01). `nickname`은 사용자가 직접 입력한 값이다

### trees — 크리스마스 트리

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `bigint` | PK, AUTO_INCREMENT | 내부용. URL에 노출하지 않음 |
| public_id | `varchar(10)` | NOT NULL, UNIQUE, **utf8mb4_bin** (대소문자 구분) | 공유 링크 ID (POL-TRE-03, A-03) |
| owner_id | `bigint` | NOT NULL, UNIQUE, FK → users.id ON DELETE CASCADE | UNIQUE로 1인 1트리 보장 (POL-TRE-01). 탈퇴 7일 뒤 계정을 지울 때 함께 지워진다 |
| created_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)`, KST | |

- 트리 이름 컬럼(`name`)은 V2에서 지웠다. 화면에는 트리 주인 닉네임(`users.nickname`)으로 `{닉네임}의 트리`를 보여 준다 (#58)

### messages — 편지 (장식)

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `bigint` | PK, AUTO_INCREMENT | |
| tree_id | `bigint` | NOT NULL, FK → trees.id ON DELETE CASCADE | 탈퇴 7일 뒤 실제 삭제할 때 함께 삭제 (POL-PRV-03) |
| request_id | `char(36)` | NOT NULL | 중복 저장 방지 번호(멱등성 키). FE가 만든 UUID 문자열. 사람을 식별하는 값이 아니며 중복 판단 외에 쓰지 않는다 (#81). V3에서 추가 |
| nickname | `varchar(10)` | NOT NULL | 마스킹 후 (POL-MSG-02) |
| content | `varchar(500)` | NOT NULL | 마스킹 후, 일반 텍스트 (POL-MSG-01, 07). 줄바꿈은 `\n`으로 바꿔 저장한다 (TD-12) |
| character_id | `integer` | NOT NULL, FK → characters.id | 포켓몬 팩의 행을 가리킨다 (POL-CHR-02) |
| shiny | `boolean` | NOT NULL, default `false` | 이로치 당첨 (POL-CHR-12). 공개 전에도 트리에 반짝임으로 보인다. V3에서 추가 |
| ball_id | `integer` | NOT NULL, FK → balls.id | 장식으로 달리는 볼. **작성자가 고른다** (기본값 몬스터볼). 12/25 전에 트리에 보인다 |
| created_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)`, KST | 장식 배치 순서 (POL-TRE-04) |

- `selection_type`(직접/랜덤)은 숨김 랜덤을 없애며 V3에서 삭제했다 (POL-CHR-04, 2026-11-20)
- UNIQUE (`tree_id`, `request_id`) — 같은 트리에 같은 편지가 두 번 저장되지 않게 하는 마지막 안전장치. 재요청은 트리 행 잠금 뒤 이 키로 먼저 찾아 처음 저장한 편지를 돌려준다 (#81, [API 명세](../api/api-spec.md)). V3에서 추가
- INDEX (`tree_id`, `created_at`) — 트리 화면 조회와 페이지 넘김
- INDEX (`tree_id`, `character_id`) — 모아보기 집계
- 삭제는 행 삭제(hard delete)다 (POL-MSG-06)
- MySQL `utf8mb4`의 `varchar(n)`은 글자(코드 포인트) 수 기준이라 한글·이모지 길이 제한과 맞는다. 앱에서도 같은 기준(`codePointCount`)으로 검증한다 (TD-12)
- MySQL 기본 콜레이션(`utf8mb4_0900_ai_ci`)은 대소문자를 구분하지 않는다. 대소문자가 다른 값을 구분해야 하는 컬럼(공유 ID, 제공자 고유 ID, 볼 아이템 키)은 `utf8mb4_bin`으로 둔다
- 길이 초과는 MySQL `STRICT` 모드에서만 오류가 난다(아니면 잘려서 저장). 운영 DB의 `sql_mode`와 상관없이 앱에서 먼저 검증한다

### ~~tree_companions~~ — 계획 삭제 (2026-12-03)

함께 지낼 포켓몬을 없애(TD-06) 이 표는 만들지 않는다. 마이그레이션된 적이 없다. 트리 옆 포켓몬은 `reply_openings`와 공용 편지에서 계산한다.

### public_letters — 포켓몬 공용 트리 편지 (TD-02, V4)

개인 트리 편지(`messages`)와 따로 둔다. 작성자(로그인 필수), 포켓몬(받는 쪽), 읽기 권한(누구나), 제한(1인 3시간 구간 한도), 신고 유무가 모두 달라서다.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `bigint` | PK, AUTO_INCREMENT | |
| author_id | `bigint` | NOT NULL, FK → users.id ON DELETE CASCADE | 작성자. 탈퇴 7일 뒤 계정을 지울 때 함께 지워진다 (POL-PRV-03, 2026-12-03 결정 #91) |
| dex_no | `integer` | NOT NULL | 받는 포켓몬의 기본 종(도감 번호). 리전폼·이로치는 기본 종 트리에 묶는다 (POL-PUB-01) |
| content | `varchar(500)` | NOT NULL | 마스킹 후, 일반 텍스트 (POL-PUB-04, 10) |
| ball_id | `integer` | NOT NULL, FK → balls.id | 장식으로 달리는 볼. `messages.ball_id`와 같이 FK로 잇는다. 볼은 지우지 않고 `active`로 숨기므로 FK로 막히는 일이 없다 (2026-12-03 결정 #91) |
| request_id | `char(36)` | NOT NULL | 중복 저장 방지 번호 (POL-PUB-11) |
| hidden | `boolean` | NOT NULL, default `false` | 숨김. 신고 5건이면 자동으로, 또는 운영자가 SQL로 바꾼다. 되돌릴 수 있다 (POL-RPT) |
| reviewed_at | `datetime(6)` | NULL | (TD-18) 운영자가 내용을 확인한 시각. 숨김을 되돌릴 때 함께 채운다. 값이 있으면 신고가 더 쌓여도 자동으로 숨기지 않는다. 편지는 고칠 수 없어 한 번 확인이면 충분하다 |
| created_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)`, KST | |

- UNIQUE (`author_id`, `request_id`) — 같은 편지 재전송 방지. 구간 한도 확인보다 먼저 이 키로 찾는다 (TD-16)
- INDEX (`dex_no`, `created_at`) — 트리 보기
- INDEX (`created_at`) — 랜딩 3시간 집계
- INDEX (`author_id`, `dex_no`) — 구간 한도, 답장 계산
- CHECK: `dex_no > 0`, 내용 공백만 불가
- 인덱스는 기능 구현 때 EXPLAIN으로 다시 본다 (예: 집계용 `(hidden, created_at, dex_no)`)
- 작성자 닉네임은 저장하지 않고 계정 닉네임(`users.nickname`)을 쓴다 (MR-01)
- 신고는 `public_letter_reports`에 적는다 (아래)

### reply_openings — 답장을 연 기록 (TD-09, V4)

트리 주인이 포켓몬 답장을 연 사실만 적는다. 이 포켓몬이 트리 옆을 걸어 다닌다 (POL-CMP-08, 12).

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| user_id | `bigint` | NOT NULL, FK → users.id ON DELETE CASCADE | 트리 주인. 탈퇴 7일 뒤 계정을 지울 때 함께 지워진다 (2026-12-03 결정 #91) |
| dex_no | `integer` | NOT NULL | 답장을 보낸 포켓몬의 기본 종 |
| opened_at | `datetime(6)` | NOT NULL, KST | 처음 연 시각 |

- PRIMARY KEY (`user_id`, `dex_no`) — 포켓몬마다 한 번만 적는다
- 답장 문구와 이로치는 저장하지 않는다. 이로치는 FE가 화면에 보여 줄 때마다 뽑는다 (POL-CMP-11)
- 트리 옆 포켓몬 = 답장이 왔고(숨기지 않은 공용 편지 1통 이상, 작성자 비탈퇴) **그리고** 이 표에 있는 포켓몬. 편지가 숨겨지면 행은 그대로 두고 계산에서 빠진다
- 탈퇴 7일 뒤 계정을 지울 때 FK CASCADE로 함께 지워진다 (#91)

### reply_texts — 포켓몬 답장 문구 (TD-24, V4)

포켓몬 답장의 문구. **운영자가 코드 배포 없이 SQL로 추가·수정한다** (F-PUB-07). 답장을 열 때마다 현재 문구를 읽으므로 고치면 이미 받은 답장도 새 문구로 보인다 (POL-PUB-09).

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `bigint` | PK, AUTO_INCREMENT | |
| dex_no | `integer` | NULL, UNIQUE | 고유 답장을 받는 포켓몬의 기본 종. **NULL이면 공통 문구**다 |
| text | `varchar(500)` | NOT NULL | 답장 문구. `{nickname}`은 트리 주인 닉네임, `{pokemon}`은 포켓몬 이름으로 바꿔 보여 준다 |
| updated_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)` ON UPDATE, KST | 마지막으로 고친 시각 |

- 답장 문구 = 그 포켓몬의 행이 있으면 그 문구, 없으면 공통 문구(`dex_no IS NULL`). 두 행이 모두 없으면 쓰는 중이다. 공통 행을 복원하면 고유 문구가 없는 답장도 즉시 열린다 (#380)
- MySQL의 UNIQUE는 NULL을 여럿 허용하므로 공통 문구가 둘 이상이면 `id`가 가장 작은 것을 쓴다. 공통 문구는 하나만 두는 것을 원칙으로 한다
- 공통 문구 한 줄은 V4 마이그레이션으로 넣었다: `{nickname}, 편지 고마워! 메리 크리스마스, 그리고 새해 복 많이 받아. — {pokemon}` (2026-12-04 사람이 정함). 고유 답장은 운영자가 SQL로 넣는다
- 운영자 예: `INSERT INTO reply_texts (dex_no, text) VALUES (385, '{nickname}, 편지 고마워! 소원 하나를 꼭 이뤄 줄게. — {pokemon}');`

### public_letter_reports · unite_letter_reports — 신고 (TD-17, `public_letter_reports`는 V4, `unite_letter_reports`는 V5)

공용 편지 신고를 적는다. 편지 종류마다 표를 하나씩 둔다. 두 표의 모양은 같고, 가리키는 편지만 다르다.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| public_letter_id / unite_letter_id | `bigint` | NOT NULL, FK → `public_letters.id` / `unite_letters.id` ON DELETE CASCADE | 신고한 편지. 편지가 지워지면 신고도 지워진다 |
| reporter_id | `bigint` | NOT NULL, FK → users.id ON DELETE CASCADE | 신고한 사람. **로그인한 회원만 신고한다** (POL-RPT-01). 신고자가 탈퇴해 7일 뒤 지워지면 신고도 지워진다 (#91) |
| created_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)`, KST | 신고 시각 |

- PRIMARY KEY (편지, `reporter_id`) — 같은 사람의 중복 신고는 1건이다. 다시 누르면 새로 저장하지 않는다 (POL-RPT-02)
- INDEX (`reporter_id`) — 신고자 탈퇴 시 CASCADE 삭제용 (PK 첫 칸이 편지라 따로 둔다)
- 신고 사유는 받지 않는다 (TD-17). 필요해지면 NULL 허용 칸으로 추가한다
- **자동 숨김:** 신고를 저장한 뒤 그 편지의 신고 수가 5 이상이고 `reviewed_at`이 비어 있으면 `hidden = true`로 바꾼다. 신고자가 탈퇴해 신고 수가 5 아래로 줄어도 이미 숨긴 편지는 그대로 둔다 (되돌리기는 운영자만)
- 편지 종류마다 표를 나눈 이유: 두 편지 표에 각각 FK를 걸 수 있어 "한 칸만 채우기" 같은 규칙이 필요 없다. 신고 양이 적어 운영자가 두 표를 따로 보는 부담도 작다 (TD-17)

### unite_letters — 유나이트 작별 편지 (TD-19, V5)

유나이트 작별 트리(트리 1개)의 편지. 로그인 없이 쓰므로 작성자 계정이 없다 (POL-UNI-01). 포켓몬 공용 편지와 작성자·닉네임·포켓몬·한도·답장이 모두 달라 따로 둔다 (TD-02와 같은 이유).

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `bigint` | PK, AUTO_INCREMENT | |
| request_id | `char(36)` | NOT NULL, UNIQUE | 중복 저장 방지 번호. 같은 번호가 다시 오면 처음 저장한 편지를 돌려준다 (`messages`와 같은 방식). 작성자가 없어 번호만으로 찾는다 |
| nickname | `varchar(10)` | NOT NULL | 편지마다 직접 입력, 마스킹 후 (POL-UNI-01, 06) |
| content | `varchar(500)` | NOT NULL | 마스킹 후, 일반 텍스트 |
| unite_character_id | `integer` | NOT NULL, FK → unite_characters.id | 주력 포켓몬 (POL-UNI-02). 트리에는 이 포켓몬의 얼굴 우표가 장식으로 달린다 |
| hidden | `boolean` | NOT NULL, default `false` | 신고 5건 자동 또는 운영자 숨김 (POL-RPT) |
| reviewed_at | `datetime(6)` | NULL | 운영자 확인 시각. `public_letters.reviewed_at`과 같다 (TD-18) |
| created_at | `datetime(6)` | NOT NULL, default `CURRENT_TIMESTAMP(6)`, KST | 장식 배치 순서 |

- INDEX (`created_at`) — 트리 보기와 페이지 넘김
- **볼 칸이 없다** (2026-12-03 TD-22). 유나이트 트리는 볼 오너먼트 대신 주력 포켓몬 얼굴 우표를 달아, 볼을 고르지 않는다
- 작성자가 없어 탈퇴 삭제와 무관하다. 서비스 종료(2027-04-01 00:00 KST) 때 모든 데이터와 함께 지운다 (MR-19)
- 도배 방지: 화면에서 5분 대기, 서버는 개인 트리 편지와 같은 IP 제한(1분 5회, 1시간 30회, 카운터는 따로). IP는 메모리에서만 쓰고 저장하지 않는다 (POL-UNI-03, 2026-12-04 TD-29)
- CHECK: 닉네임·내용 공백만 불가

### unite_characters — 유나이트 포켓몬 목록 (TD-20, V5)

유나이트 편지에서 고르는 주력 포켓몬. 유나이트에 나오는 포켓몬만 넣는다 (약 80종). `characters`(포켓몬 팩)와 따로 둔다. 같은 번호 규칙을 쓰면 `characters`의 번호와 겹치고(피카츄 2500), 세대·타입 같은 필수 칸이 필요 없어서다.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `integer` | PK | `도감 번호 × 100 + 폼 번호`. `characters`와 같은 규칙이지만 표가 달라 겹쳐도 된다. 다시 시드해도 바뀌지 않는다 (편지가 참조) |
| dex_no | `integer` | NOT NULL | 전국도감 번호 |
| form | `varchar(20)` | NOT NULL, default `base` | 유나이트에 나오는 폼 (`alola`, `galar`, `mega-x`, `mega-y` 등) |
| name_ko | `varchar(50)` | NOT NULL | 화면 이름 |
| slug | `varchar(40)` | NOT NULL, UNIQUE, **utf8mb4_bin** | 영어 이름. 소문자, 띄어쓰기·특수문자는 `-`, 폼은 뒤에 붙인다 (`absol`, `mr-mime`, `ninetales-alola`, `mewtwo-mega-x`). **이미지 파일 이름이다** (TD-22) |
| sort_order | `integer` | NOT NULL | 선택기 정렬 |
| active | `boolean` | NOT NULL, default `true` | 선택기에 노출할지. 행은 지우지 않는다 |

- UNIQUE (`dex_no`, `form`)
- CHECK: `dex_no > 0`, `slug`는 소문자·숫자와 단어 사이 `-` 하나만 (`^[a-z0-9]+(-[a-z0-9]+)*$`). 이미지 파일 이름이라 오타를 DB에서 막는다
- 데이터는 시드(`SEED_TARGETS=unite`)로 넣는다. **목록 = 유나이트 이미지 폴더의 파일 이름**이다: `full/`과 `stamp/`에 둘 다 있는 `{slug}.webp`만 넣고, 도감 번호와 한국어 이름은 PokéAPI에서 받는다. 저장소에 목록 파일을 두지 않는다 (#118, POL-IP-04). 폴더에서 빠진 포켓몬은 지우지 않고 `active = false`로 끈다 (편지가 참조)
- **이미지는 포켓몬마다 2장**이고 주소는 저장하지 않고 `slug`로 만든다 (이로치 주소를 일반 주소에서 만드는 것과 같은 방식, #80) (TD-22)
  - 전신 `/unite/full/{slug}.webp` — 포켓몬 선택 화면, 열린 편지
  - 얼굴 확대 `/unite/stamp/{slug}.webp` — 유나이트 트리의 장식. FE가 우표 모양으로 가공한다
- 대체 팩으로 바꾸면 `characters`와 같이 `dex_no`로 오너먼트에 대응시킨다 (POL-IP-02, POL-UNI-05)

### characters — 캐릭터 팩 (포켓몬)

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `integer` | PK | **`도감 번호 × 100 + 폼 번호`** (피카츄 2500, 알로라 라이츄 2601). 시드 스크립트가 이 규칙으로 정하므로 다시 시드해도 바뀌지 않는다 (편지가 참조) |
| pack | `varchar(20)` | NOT NULL | 현재 `pokemon`만 있음 |
| dex_no | `integer` | NOT NULL | 전국도감 번호 |
| form | `varchar(20)` | NOT NULL, default `base` | `base`, `alola`, `galar`, `hisui`, `paldea` (POL-CHR-01). 한 지역에 폼이 여럿이면 접미사로 구분한다: 팔데아 켄타로스 `paldea-combat`, `paldea-blaze`, `paldea-aqua` |
| name_ko | `varchar(50)` | NOT NULL | 화면 이름. **리전폼도 원래 이름 그대로** (알로라 라이츄 → `라이츄`, 팔데아 켄타로스 3종 → `켄타로스`). 구분은 `form`으로만 한다 (POL-CHR-06) |
| image_url | `varchar(500)` | NOT NULL | 외부 스프라이트 URL (A-09). PokéAPI `front_default`. **피카츄(25) 기본 폼만 암컷 그림 `front_female`**을 쓴다 (#264). 이로치 주소도 이 주소에서 만든다 |
| generation | `smallint` | NOT NULL, CHECK 1~9 | 폼이 처음 나온 세대 (POL-CHR-07). 알로라 라이츄 = 7 |
| type1 | `varchar(10)` | NOT NULL | 첫 번째 타입. PokéAPI 영문 이름 (`electric` 등) |
| type2 | `varchar(10)` | NULL | 두 번째 타입. 단일 타입이면 NULL |
| sort_order | `integer` | NOT NULL | 선택기 정렬 (도감 번호 → 폼) |
| active | `boolean` | NOT NULL, default `true` | 선택기에 노출할지 |

- UNIQUE (`pack`, `dex_no`, `form`)
- 데이터는 Flyway가 아니라 **시드 스크립트**로 넣는다. 저장소에 포켓몬 데이터 파일을 커밋하지 않기 위해서다 (POL-IP-04, A-10)

### balls — 장식용 볼

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | `integer` | PK | **PokéAPI 아이템 id** 그대로. 다시 시드해도 바뀌지 않는다 (편지가 참조) |
| item_key | `varchar(30)` | NOT NULL, UNIQUE, **utf8mb4_bin** | PokéAPI 아이템 이름 (`poke-ball`, `lapoke-ball` 등) |
| name_ko | `varchar(30)` | NOT NULL | 화면 이름. 일반 볼과 이름이 겹치는 히스이 볼 4종은 `몬스터볼(히스이)`, `슈퍼볼(히스이)`, `하이퍼볼(히스이)`, `헤비볼(히스이)` |
| image_url | `varchar(500)` | NOT NULL | 외부 아이템 스프라이트 URL (POL-IP-03) |
| sort_order | `integer` | NOT NULL | 볼 선택기 정렬 |
| active | `boolean` | NOT NULL, default `true` | 선택기에 노출할지 |

- PokéAPI `item-pocket/pokeballs`의 38종 전체 (일반, 특수, 구 볼, 히스이). 2026-11-18 기준 모두 한국어 이름과 스프라이트가 있다
- 데이터는 characters와 같은 시드 스크립트로 넣는다

## 저장하지 않는 것

| 데이터 | 처리 | 정책 |
|---|---|---|
| 로그인 세션 | 서버 메모리 (Spring Session 미사용) | POL-ACC-03 |
| Rate Limit 카운터, IP 주소 | 서버 메모리 | POL-ABU-02 |
| 작성 중인 편지 | 작성자 브라우저 로컬스토리지 | POL-MSG-05 |
| 마스킹 전 원문 | 저장하지 않음 | POL-FLT-03 |
| 대체 캐릭터 팩 | DB가 아니라 FE 에셋 + 매핑 규칙 | 아래 참고 |
| 공지 배너 문구, 공개 시각, 활성 팩, 켜진 로그인 제공자 | 서버 설정(환경 변수) | |
| 포켓몬 공용 트리 | 표 없음. 트리가 있는지와 편지 수는 `public_letters`를 세서 안다 (TD-03) | POL-PUB-02 |
| 유나이트 작별 트리 | 표 없음. 트리가 전체에 하나라 구분할 번호·주인·`tree_id`가 필요 없고, `unite_letters`의 편지는 모두 이 트리의 편지다. 공개 시각은 `REVEAL_AT`을 같이 쓰고, 접수 마감(2027-03-23 09:00 KST)은 서버 설정(예: `UNITE_CLOSE_AT`), 제목·소개 문구는 FE 문구 설정에 둔다. 작별 트리가 더 생기면 그때 표를 만든다 (2026-12-03 TD-23) | POL-UNI-01, 04 |
| 포켓몬 답장 | 표 없음. 트리 주인이 숨기지 않은 공용 편지를 보낸 포켓몬을 `public_letters`에서 묶어 계산한다. 문구는 볼 때 현재 문구를 쓴다 (TD-04) | POL-PUB-07, 09 |
| 랜딩 3시간 순위, 트리 찾기 인기 포켓몬 | 표 없음. **서버 메모리**(`LandingService`)에 구간마다 한 번 센 결과를 두고 다음 구간까지 고정한다. 구간이 바뀐 뒤 첫 요청 때 센다. 랜딩 인기 트리와 인기 포켓몬 top 3(#286)가 같은 집계를 쓴다. 서버를 재시작하면 다시 센다 | POL-LND-01, POL-PUB-13 |
| 트리 옆 포켓몬 6마리 선택, 이로치 | FE가 새로고침마다 뽑는다. 저장하지 않음 | POL-CMP-10, 11 |
| 일일 서버 지표 | DB 표 없이 서버의 `metrics.csv` 파일 (TD-14) | POL-OPS-07 |
| 포켓몬 답장 장식의 볼 | 저장하지 않음. 항상 몬스터볼 (2026-12-04 TD-25) | POL-PUB-08 |
| 유나이트 포켓몬 이미지 파일 | DB도 저장소도 아닌 **배포 서버 폴더**(`full/`, `stamp/`). Caddy가 `/unite/*`로 제공한다. 공개 저장소에 커밋하지 않는다 (TD-21, #94) | POL-UNI-05 |

## 대체 팩 매핑

대체 팩은 직접 만든 오너먼트 N종으로, 저장소에 넣는다. DB는 바꾸지 않는다.

```
활성 팩이 pokemon  → characters.name_ko, image_url 을 그대로 쓴다
활성 팩이 ornament → ornament 번호 = characters.dex_no % N
                     이름은 "오너먼트 #번호", 이미지는 FE 에셋
```

- 응답을 만드는 서버의 한 곳(`CharacterPresenter` 등)에서만 이 규칙을 적용한다. FE는 응답에 들어 있는 이름과 이미지 URL만 쓴다
- 대체 팩일 때는 포켓몬 선택기를 끄고, 오너먼트 N종 중에서 고르게 한다 → 이때 선택값은 해당 오너먼트에 대응하는 대표 `characters.id`로 저장한다 (세부 사항은 구현 시 확정)
- **볼도 공식 디자인이므로 함께 바꾼다.** 대체 팩일 때 장식은 일반 크리스마스 볼 M종으로 보여 준다: `장식 번호 = balls.id % M`, 이미지는 FE 에셋. 볼 선택기도 M종 중에서 고르게 하고, 선택값은 대응하는 대표 `balls.id`로 저장한다

## 주요 쿼리

```sql
-- 받은 포켓몬 모아보기 (POL-CHR-05). 이로치는 따로 묶는다 (POL-CHR-12)
SELECT character_id, shiny, count(*) AS times, min(created_at) AS first_received
FROM messages WHERE tree_id = :treeId
GROUP BY character_id, shiny ORDER BY first_received;
```

```sql
-- 내 트리의 포켓몬 답장 (TD-04). 숨기지 않은 편지가 1통 이상인 포켓몬마다 1통
SELECT dex_no, min(created_at) AS first_letter_at
FROM public_letters WHERE author_id = :userId AND hidden = false
GROUP BY dex_no;

-- 랜딩 순위: 직전 3시간 구간 (TD-03, 2026-12-16 #272, 이전: 6시간 #174). 숨긴 편지와 탈퇴 유예 중인 작성자의 편지는 세지 않는다
SELECT p.dex_no, count(*) AS letters
FROM public_letters p JOIN users u ON u.id = p.author_id
WHERE p.created_at >= :from AND p.created_at < :to
  AND p.hidden = false AND u.withdrawn_at IS NULL
GROUP BY p.dex_no ORDER BY letters DESC;
```

- 이 집계 결과로 랜딩 1등(공동 1등이면 누적 편지 수, 그래도 같으면 요청마다 무작위)과 트리 찾기 인기 포켓몬(1·1·2·3위 방식 3위까지 많아야 5개, 순위 → 누적 → 도감 번호)을 함께 만든다. 구간에 편지가 없으면 누적 편지 수로 센다 (POL-LND-02, POL-PUB-13)

- 답장이 달리는 시각 = max(공개 시각, `first_letter_at`) (POL-PUB-07)
- 랜덤 선택은 FE가 하므로 서버의 랜덤 후보 쿼리는 없다 (POL-CHR-03, 2026-11-20)

```sql
-- 운영자: 숨겨진 편지와 신고 수 보기 (POL-RPT-03). 유나이트는 unite_letters / unite_letter_reports
SELECT p.id, p.content, p.created_at, count(r.reporter_id) AS reports
FROM public_letters p LEFT JOIN public_letter_reports r ON r.public_letter_id = p.id
WHERE p.hidden = true GROUP BY p.id ORDER BY p.created_at;

-- 운영자: 확인해 보니 멀쩡해서 되돌림. 이후 신고가 쌓여도 자동으로 숨기지 않는다 (TD-18)
UPDATE public_letters SET hidden = false, reviewed_at = NOW(6) WHERE id = :id;
```

## 마이그레이션 계획

| 파일 | 내용 |
|---|---|
| `V1__create_users_trees_characters_messages.sql` | 위 5개 테이블(users, trees, characters, balls, messages), 제약, 인덱스 |
| `V2__replace_tree_name_with_owner_nickname.sql` | `users.nickname` 추가(NULL, 공백만 불가 CHECK), `trees.name`과 그 CHECK 삭제 (#58) |
| `V3__add_message_shiny_and_request_id.sql` | `messages.shiny` 추가, `messages.selection_type`과 그 CHECK 삭제 (#38, MR-20). `messages.request_id` `CHAR(36) NOT NULL`과 UNIQUE (`tree_id`, `request_id`) 추가 (#81). 기존 행이 있어도 적용되도록 `request_id`는 `UUID()`로 채운 뒤 NOT NULL로 바꾼다 (#98) |
| ~~(계획) 이후 버전 `tree_companions`~~ | 2026-12-03 계획 삭제. 함께 지낼 포켓몬을 없앴다 (TD-06) |
| `V4__add_withdrawal_public_letters_replies_reports.sql` | `users.withdrawn_at` 추가, `public_letters`·`reply_openings`·`reply_texts`(공통 문구 한 줄)·`public_letter_reports` 표와 위 제약·인덱스 (TD-02·09·10·17·18·24, #102) |
| `V5__add_unite_characters_letters_reports.sql` | `unite_characters`·`unite_letters`·`unite_letter_reports` 표와 위 제약·인덱스 (TD-17·19·20·22, #103). 데이터는 시드 #118 |
| `V7__add_pokemon_letters_private.sql` | `users.pokemon_letters_private` 추가. 기존 회원은 NULL 유지 (#366) |
| (시드) `seed` 프로필 (`SeedRunner`) | PokéAPI → characters, balls, 유나이트 이미지 폴더 + PokéAPI → unite_characters. 실행: `./gradlew bootRun --args='--spring.profiles.active=seed'`, 배포는 `java -jar backend.jar --spring.profiles.active=seed`. 배포 환경에서 1회 실행, 다시 실행해도 같은 결과(idempotent). 끝나도 프로세스가 종료되지 않는 문제가 있다(#160). 세대는 `pokemon-form` → `version_group` → `generation`, 타입은 `pokemon.types`에서 받는다 (POL-CHR-07) |

## 용량 추정

- 편지 1행 ≈ 최대 2 KB (내용 500자 × 한글 UTF-8 3바이트 + 나머지 컬럼과 인덱스)
- 트리당 최대 200개(A-08) → 트리 하나에 최대 약 0.4 MB
- 공용 편지 1행 ≈ 최대 2 KB. 1인 3시간 3통(하루 최대 24통)이라 사용자 1명당 하루 최대 약 48 KB다
- 답장을 연 기록은 1행 수십 바이트, 사용자당 많아야 수십 행이라 용량에 거의 영향이 없다
- 500 MB 기준으로 꽉 찬 트리 약 1,200개 분량이다. 실제로는 대부분 트리가 훨씬 적게 받을 것으로 보지만, **사용자 수는 추정 근거가 없다**
