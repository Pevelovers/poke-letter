-- V4: 탈퇴 7일 유예, 포켓몬 공용 트리 편지, 답장, 신고 (#102, docs/product/erd.md)
-- 시각은 KST로 저장한다 (TD-13). 사용자에게 딸린 행은 FK ON DELETE CASCADE로 계정과 함께 지운다 (#91)

-- 탈퇴 신청 시각. NULL이면 정상, 값이 있으면 7일 유예 중이라 없는 사람처럼 숨긴다 (POL-PRV-03, TD-10)
ALTER TABLE users
    ADD COLUMN withdrawn_at DATETIME(6) NULL AFTER nickname;

-- 포켓몬 공용 트리 편지 (TD-02). 작성자 닉네임은 저장하지 않고 계정 닉네임을 쓴다 (MR-01)
-- dex_no: 받는 포켓몬의 기본 종. 리전폼은 기본 종 트리에 묶는다 (POL-PUB-01)
CREATE TABLE public_letters (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    author_id   BIGINT       NOT NULL,
    dex_no      INT          NOT NULL,
    content     VARCHAR(500) NOT NULL,
    ball_id     INT          NOT NULL,
    request_id  CHAR(36)     NOT NULL,
    hidden      BOOLEAN      NOT NULL DEFAULT FALSE,
    reviewed_at DATETIME(6)  NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_public_letters PRIMARY KEY (id),
    CONSTRAINT fk_public_letters_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_public_letters_ball FOREIGN KEY (ball_id) REFERENCES balls (id),
    -- 같은 편지 재전송 방지. 하루 한도 확인보다 먼저 이 키로 찾는다 (POL-PUB-11, TD-16)
    CONSTRAINT uk_public_letters_author_request UNIQUE (author_id, request_id),
    CONSTRAINT ck_public_letters_dex_no CHECK (dex_no > 0),
    CONSTRAINT ck_public_letters_content_not_blank CHECK (TRIM(content) <> ''),
    -- 트리 보기 (POL-PUB-05)
    INDEX ix_public_letters_dex_created (dex_no, created_at),
    -- 랜딩 3시간 집계 (POL-LND-01)
    INDEX ix_public_letters_created (created_at),
    -- 하루 한도, 답장 계산 (POL-PUB-06, 07). author_id FK 인덱스를 겸한다
    INDEX ix_public_letters_author_dex (author_id, dex_no)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 트리 주인이 포켓몬 답장을 연 기록 (TD-09). 이 포켓몬이 트리 옆을 걷는다 (POL-CMP-08, 12)
CREATE TABLE reply_openings (
    user_id   BIGINT      NOT NULL,
    dex_no    INT         NOT NULL,
    opened_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_reply_openings PRIMARY KEY (user_id, dex_no),
    CONSTRAINT fk_reply_openings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_reply_openings_dex_no CHECK (dex_no > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 포켓몬 답장 문구 (TD-24). 운영자가 SQL로 추가·수정한다 (F-PUB-07)
-- dex_no가 NULL이면 공통 문구. {nickname}은 트리 주인 닉네임, {pokemon}은 포켓몬 이름으로 바꿔 보여 준다
CREATE TABLE reply_texts (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    dex_no     INT          NULL,
    text       VARCHAR(500) NOT NULL,
    updated_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_reply_texts PRIMARY KEY (id),
    CONSTRAINT uk_reply_texts_dex_no UNIQUE (dex_no),
    CONSTRAINT ck_reply_texts_dex_no CHECK (dex_no IS NULL OR dex_no > 0),
    CONSTRAINT ck_reply_texts_text_not_blank CHECK (TRIM(text) <> '')
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 공통 답장 문구 (2026-12-04 사람이 정함)
INSERT INTO reply_texts (dex_no, text)
VALUES (NULL, '{nickname}, 편지 고마워! 메리 크리스마스, 그리고 새해 복 많이 받아. — {pokemon}');

-- 공용 편지 신고 (TD-17). 로그인한 회원만 신고하고, 같은 사람의 중복 신고는 1건이다 (POL-RPT-01, 02)
CREATE TABLE public_letter_reports (
    public_letter_id BIGINT      NOT NULL,
    reporter_id      BIGINT      NOT NULL,
    created_at       DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_public_letter_reports PRIMARY KEY (public_letter_id, reporter_id),
    CONSTRAINT fk_public_letter_reports_letter FOREIGN KEY (public_letter_id)
        REFERENCES public_letters (id) ON DELETE CASCADE,
    CONSTRAINT fk_public_letter_reports_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE,
    -- 신고자 FK 인덱스 (탈퇴 CASCADE)
    INDEX ix_public_letter_reports_reporter (reporter_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
