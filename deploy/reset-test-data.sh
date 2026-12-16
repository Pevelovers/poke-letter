#!/usr/bin/env bash
# 출시 직전에 QA 데이터를 지운다. 계정, 트리, 모든 편지, 신고, 답장을 연 기록이 사라진다.
# 시드 데이터(characters, balls, unite_characters, reply_texts)와 스키마는 남는다.
#
#   ./reset-test-data.sh
set -euo pipefail
cd "$(dirname "$0")"

# 출시 뒤에 실수로 실행하면 실제 사용자의 편지가 사라진다
if (( $(TZ=Asia/Seoul date +%Y%m%d) > 20261218 )); then
  echo "출시일(2026-12-18)이 지나 실행하지 않습니다" >&2
  exit 1
fi

mysql_run() {
  docker compose exec -T mysql sh -c \
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -u root --default-character-set=utf8mb4 --table "$MYSQL_DATABASE"'
}
count_sql="SELECT
  (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM trees) trees,
  (SELECT COUNT(*) FROM messages) messages, (SELECT COUNT(*) FROM public_letters) public_letters,
  (SELECT COUNT(*) FROM unite_letters) unite_letters;
SELECT
  (SELECT COUNT(*) FROM characters) characters, (SELECT COUNT(*) FROM balls) balls,
  (SELECT COUNT(*) FROM unite_characters) unite_characters, (SELECT COUNT(*) FROM reply_texts) reply_texts;"

echo "지금 데이터 (위: 지울 것, 아래: 남길 것)"
echo "$count_sql" | mysql_run
read -r -p "모두 지우려면 delete all 이라고 입력하세요: " answer
[[ "$answer" == "delete all" ]] || { echo "그만뒀다"; exit 1; }

./backup.sh
# 로그인 세션과 인기 순위는 앱 메모리에 있어 앱을 함께 내렸다 올린다
docker compose stop app
# users를 지우면 트리, 편지, 답장을 연 기록, 신고가 FK CASCADE로 함께 지워진다. 유나이트 편지는 계정이 없어 따로 지운다
mysql_run <<'SQL'
START TRANSACTION;
DELETE FROM users;
DELETE FROM unite_letters;
COMMIT;
ALTER TABLE users AUTO_INCREMENT = 1;
ALTER TABLE messages AUTO_INCREMENT = 1;
ALTER TABLE public_letters AUTO_INCREMENT = 1;
ALTER TABLE unite_letters AUTO_INCREMENT = 1;
SQL
docker compose start app
echo "삭제 완료"
echo "$count_sql" | mysql_run
