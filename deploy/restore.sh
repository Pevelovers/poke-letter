#!/usr/bin/env bash
# 백업 파일로 운영 DB를 되돌린다 (#23). 지금 데이터는 사라지고 백업 시점으로 돌아간다.
#
#   ./restore.sh ~/pokeletter-backup/pokeletter-20261218-043000.sql.gz
set -euo pipefail
file="${1:?사용법: ./restore.sh <백업 파일.sql.gz>}"
file="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"
cd "$(dirname "$0")"

gzip -dc "$file" | tail -n 1 | grep -q '^-- Dump completed' || {
  echo "온전한 백업 파일이 아니다: $file" >&2
  exit 1
}
echo "DB를 지우고 $file 로 되돌립니다. 백업 뒤에 쓰인 편지는 사라집니다."
read -r -p "계속하려면 restore 라고 입력하세요: " answer
[[ "$answer" == "restore" ]] || { echo "그만뒀다"; exit 1; }

# 되돌리기 전 상태도 남겨 둔다
./backup.sh
docker compose stop app
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root -e \
  "DROP DATABASE \`$MYSQL_DATABASE\`; CREATE DATABASE \`$MYSQL_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci"'
gzip -dc "$file" | docker compose exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -u root --default-character-set=utf8mb4 "$MYSQL_DATABASE"'
docker compose start app
echo "복구 완료. 'docker compose logs -f app'으로 앱이 정상 기동하는지 확인하세요"
