-- V5: 유나이트 작별 트리 (#103, docs/product/erd.md). 트리는 하나이고 로그인 없이 쓴다 (POL-UNI-01)
-- 서비스 종료(2027-03-23) 때 모든 데이터와 함께 지운다 (MR-19)

-- 유나이트 포켓몬 목록 (TD-20). id는 시드가 규칙(도감 번호 × 100 + 폼 번호)으로 정하고 바꾸지 않는다 (편지가 참조)
-- 이미지 주소는 저장하지 않고 slug로 만든다: /unite/full/{slug}.webp, /unite/stamp/{slug}.webp (TD-22)
CREATE TABLE unite_characters (
    id         INT         NOT NULL,
    dex_no     INT         NOT NULL,
    form       VARCHAR(20) NOT NULL DEFAULT 'base',
    name_ko    VARCHAR(50) NOT NULL,
    slug       VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    sort_order INT         NOT NULL,
    active     BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_unite_characters PRIMARY KEY (id),
    CONSTRAINT uk_unite_characters_dex_form UNIQUE (dex_no, form),
    CONSTRAINT uk_unite_characters_slug UNIQUE (slug),
    CONSTRAINT ck_unite_characters_dex_no CHECK (dex_no > 0),
    -- 이미지 파일 이름이라 소문자·숫자와 단어 사이 '-'만 쓴다 (예: mr-mime, mewtwo-mega-x)
    CONSTRAINT ck_unite_characters_slug CHECK (REGEXP_LIKE(slug, '^[a-z0-9]+(-[a-z0-9]+)*$', 'c'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 유나이트 작별 편지 (TD-19). 작성자 계정이 없고, 볼 대신 주력 포켓몬 얼굴 우표가 달린다 (TD-22)
-- 닉네임과 내용은 마스킹한 뒤에 저장한다 (POL-UNI-06)
CREATE TABLE unite_letters (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    request_id         CHAR(36)     NOT NULL,
    nickname           VARCHAR(10)  NOT NULL,
    content            VARCHAR(500) NOT NULL,
    unite_character_id INT          NOT NULL,
    hidden             BOOLEAN      NOT NULL DEFAULT FALSE,
    reviewed_at        DATETIME(6)  NULL,
    created_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_unite_letters PRIMARY KEY (id),
    -- 작성자가 없어 요청 번호만으로 같은 편지를 찾는다
    CONSTRAINT uk_unite_letters_request UNIQUE (request_id),
    CONSTRAINT fk_unite_letters_character FOREIGN KEY (unite_character_id) REFERENCES unite_characters (id),
    CONSTRAINT ck_unite_letters_nickname_not_blank CHECK (TRIM(nickname) <> ''),
    CONSTRAINT ck_unite_letters_content_not_blank CHECK (TRIM(content) <> ''),
    -- 트리 보기와 페이지 넘김 (최근 편지부터)
    INDEX ix_unite_letters_created (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 유나이트 편지 신고 (TD-17). 로그인한 회원만 신고하고, 같은 사람의 중복 신고는 1건이다 (POL-RPT-01, 02)
CREATE TABLE unite_letter_reports (
    unite_letter_id BIGINT      NOT NULL,
    reporter_id     BIGINT      NOT NULL,
    created_at      DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_unite_letter_reports PRIMARY KEY (unite_letter_id, reporter_id),
    CONSTRAINT fk_unite_letter_reports_letter FOREIGN KEY (unite_letter_id)
        REFERENCES unite_letters (id) ON DELETE CASCADE,
    CONSTRAINT fk_unite_letter_reports_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE,
    -- 신고자 FK 인덱스 (탈퇴 CASCADE)
    INDEX ix_unite_letter_reports_reporter (reporter_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
