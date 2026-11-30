-- V2: 트리 이름 대신 트리 주인 닉네임 (#58, POL-TRE-02)
-- 닉네임은 계정에 둔다. 로그인 직후에는 없고(NULL), 트리를 만들 때 한 번 정하며 바꿀 수 없다.
-- 화면에는 "{닉네임} 의 트리"로 보인다. 운영 데이터가 생기기 전이라 기존 트리 이름은 옮기지 않는다.

ALTER TABLE users
    ADD COLUMN nickname VARCHAR(10) NULL AFTER provider_user_id;

-- NULL은 CHECK를 통과한다. 값이 있으면 공백만으로 이뤄질 수 없다
ALTER TABLE users
    ADD CONSTRAINT ck_users_nickname_not_blank CHECK (TRIM(nickname) <> '');

ALTER TABLE trees
    DROP CHECK ck_trees_name_not_blank;

ALTER TABLE trees
    DROP COLUMN name;
