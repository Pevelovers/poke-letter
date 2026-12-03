-- V3: 메시지 이로치와 중복 저장 방지 번호 (#98, docs/product/erd.md)
-- 숨김 랜덤을 없애 selection_type을 지운다 (#38, MR-20).
-- 운영 데이터가 생기기 전이지만, 로컬 DB에 메시지가 있어도 적용되도록 request_id는 기존 행을 채운 뒤 NOT NULL로 바꾼다.

-- 이로치 당첨 (POL-CHR-12). 기존 행은 이로치가 아니다
ALTER TABLE messages
    ADD COLUMN shiny BOOLEAN NOT NULL DEFAULT FALSE AFTER character_id;

-- CHECK가 칸을 가리키면 칸을 지울 수 없으므로 CHECK부터 지운다
ALTER TABLE messages
    DROP CHECK ck_messages_selection_type;

ALTER TABLE messages
    DROP COLUMN selection_type;

-- 중복 저장 방지 번호(멱등성 키). FE가 만든 UUID 문자열 (#81)
ALTER TABLE messages
    ADD COLUMN request_id CHAR(36) NULL AFTER tree_id;

UPDATE messages SET request_id = UUID() WHERE request_id IS NULL;

ALTER TABLE messages
    MODIFY COLUMN request_id CHAR(36) NOT NULL;

-- 같은 트리에 같은 편지가 두 번 저장되지 않게 하는 마지막 안전장치
ALTER TABLE messages
    ADD CONSTRAINT uk_messages_tree_request UNIQUE (tree_id, request_id);
