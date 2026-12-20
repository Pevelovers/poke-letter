-- NULL: 미선택(나만 보기), TRUE: 나만 보기 선택, FALSE: 공개 선택
ALTER TABLE users
    ADD COLUMN pokemon_letters_private BOOLEAN NULL;
