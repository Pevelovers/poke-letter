#!/usr/bin/env bash
# 운영 DB를 백업한다 (#23, POL-OPS-03). 서버의 deploy/ 폴더에서 실행하거나 cron에 건다.
#
#   ./backup.sh            # BACKUP_DIR에 압축 파일을 만들고 최근 BACKUP_KEEP개만 남긴다
#
# .env 또는 환경 변수 (모두 선택)
#   BACKUP_DIR         저장 폴더 (기본 $HOME/pokeletter-backup)
#   BACKUP_KEEP        남길 개수 (기본 7)
#   BACKUP_UPLOAD_URL  오브젝트 스토리지의 쓰기 전용 사전 인증 URL (/o/ 로 끝남). 있으면 VM 밖에도 올린다
set -euo pipefail
cd "$(dirname "$0")"

# .env에서 백업 설정만 읽는다. 이미 환경 변수에 있으면 그 값을 쓴다
read_env() {
  [[ -f .env ]] && sed -n "s/^$1=//p" .env | tail -n 1 || true
}
BACKUP_DIR="${BACKUP_DIR:-$(read_env BACKUP_DIR)}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/pokeletter-backup}"
BACKUP_KEEP="${BACKUP_KEEP:-$(read_env BACKUP_KEEP)}"
BACKUP_KEEP="${BACKUP_KEEP:-7}"
BACKUP_UPLOAD_URL="${BACKUP_UPLOAD_URL:-$(read_env BACKUP_UPLOAD_URL)}"

# 백업에는 개인정보가 들어 있다. 나만 읽게 만든다
umask 077
mkdir -p "$BACKUP_DIR"
name="pokeletter-$(TZ=Asia/Seoul date +%Y%m%d-%H%M%S).sql.gz"
partial="$BACKUP_DIR/.$name.partial"
trap 'rm -f "$partial"' EXIT

# 비밀번호는 컨테이너 안의 환경 변수를 쓴다. 명령줄에 남지 않는다
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -u root \
  --single-transaction --routines --triggers --set-gtid-purged=OFF --default-character-set=utf8mb4 \
  "$MYSQL_DATABASE"' | gzip >"$partial"

# 중간에 끊긴 덤프를 정상 백업으로 남기지 않는다
if ! gzip -dc "$partial" | tail -n 1 | grep -q '^-- Dump completed'; then
  echo "백업 실패: 덤프가 끝까지 만들어지지 않았다" >&2
  exit 1
fi
mv "$partial" "$BACKUP_DIR/$name"
echo "백업 완료: $BACKUP_DIR/$name"

# 오래된 것부터 지운다. 이 스크립트가 만든 이름만 대상이다
ls -1 "$BACKUP_DIR" | grep -E '^pokeletter-[0-9]{8}-[0-9]{6}\.sql\.gz$' | sort -r |
  tail -n +"$((BACKUP_KEEP + 1))" | while read -r old; do rm -f "$BACKUP_DIR/$old"; done

if [[ -n "$BACKUP_UPLOAD_URL" && -z "${BACKUP_SKIP_UPLOAD:-}" ]]; then
  # URL 자체가 쓰기 권한이므로 화면에 찍지 않는다
  curl --fail --silent --show-error --upload-file "$BACKUP_DIR/$name" "${BACKUP_UPLOAD_URL%/}/$name"
  echo "오브젝트 스토리지에 올렸다"
fi
