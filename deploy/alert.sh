#!/usr/bin/env bash
# 장애와 에러를 디스코드로 알린다 (#345, #347). 서버의 deploy/ 폴더에서 실행하거나 cron에 건다.
#
#   ./alert.sh          # 확인하고, 알릴 것이 있을 때만 보낸다
#   ./alert.sh --test   # 시험 메시지를 보낸다
#
# 확인하는 것: API 응답, DB 응답, 디스크 사용량, app의 ERROR 로그 수.
# 문제가 이어지면 API·DB는 30분, 디스크는 6시간마다 다시 알린다.
#
# .env 또는 환경 변수
#   DISCORD_WEBHOOK_URL  알림을 받을 웹훅 URL (비밀). 비우면 아무것도 하지 않는다
#   SITE_ADDRESS         확인할 사이트 주소 (deploy.sh와 같은 값)
#   ALERT_STATE_DIR      지난 확인 결과를 두는 폴더 (기본 $HOME/.pokeletter-alert)
#
# 로그 내용에는 개인정보가 섞일 수 있어 건수만 보낸다.
set -euo pipefail
cd "$(dirname "$0")"

read_env() {
  [[ -f .env ]] && sed -n "s/^$1=//p" .env | tail -n 1 || true
}
WEBHOOK="${DISCORD_WEBHOOK_URL:-$(read_env DISCORD_WEBHOOK_URL)}"
SITE="${SITE_ADDRESS:-$(read_env SITE_ADDRESS)}"
STATE_DIR="${ALERT_STATE_DIR:-$HOME/.pokeletter-alert}"

if [[ -z "$WEBHOOK" ]]; then
  echo "DISCORD_WEBHOOK_URL이 없어 건너뜁니다."
  exit 0
fi

# URL을 아는 사람은 누구나 글을 보낼 수 있다. 화면과 명령줄(ps)에 남기지 않는다
# 메시지는 이 스크립트가 만든 문장만 보낸다 (따옴표·줄바꿈 없음)
send() {
  printf 'url = "%s"\n' "$WEBHOOK" |
    curl -fsS -o /dev/null --max-time 10 -H 'Content-Type: application/json' \
      -d "{\"content\":\"[PokéLetter] $1\"}" -K -
}

if [[ "${1:-}" == "--test" ]]; then
  send "알림 시험입니다."
  echo "보냈습니다. 디스코드 채널을 확인하세요."
  exit 0
fi

if [[ -z "$SITE" || "$SITE" == :* ]]; then
  BASE_URL="http://localhost${SITE}"
else
  BASE_URL="https://${SITE}"
fi

mkdir -p "$STATE_DIR"
failed=0

# check <이름> <정상 여부 0|1> <재알림 간격(초)> <문제 메시지> <복구 메시지>
# 상태 파일에는 마지막으로 알린 시각을 둔다. 보내지 못하면 바꾸지 않아 다음에 다시 보낸다
check() {
  local file="$STATE_DIR/$1" last current
  current="$(date +%s)"
  if [[ "$2" -eq 0 ]]; then
    [[ -f "$file" ]] || return 0
    if send "$5"; then rm -f "$file"; else failed=1; fi
    return 0
  fi
  local message="$4"
  if [[ -f "$file" ]]; then
    last="$(cat "$file")"
    # cron 실행 시각이 몇 초 어긋나도 한 번 밀리지 않게 1분 여유를 둔다
    ((current - ${last:-0} >= $3 - 60)) || return 0
    message="(계속) $4"
  fi
  if send "$message"; then echo "$current" >"$file"; else failed=1; fi
}

# 1. API 응답. 배포 중의 짧은 끊김에는 울리지 않도록 몇 번 다시 시도한다
api=0
curl -fsS -o /dev/null --max-time 10 --retry 3 --retry-delay 15 --retry-connrefused \
  "${BASE_URL}/api/v1/config" || api=1
check down "$api" 1800 "서비스가 응답하지 않습니다. 서버에서 로그를 확인하세요." "서비스가 다시 응답합니다."

# 2. DB 응답. 위의 API는 DB를 거치지 않으므로 DB에 직접 묻는다. 비밀번호는 컨테이너 안의 환경 변수를 쓴다
query_db() {
  timeout 20 docker compose exec -T mysql sh -c \
    'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql -u "$MYSQL_USER" --connect-timeout=5 -e "SELECT 1" "$MYSQL_DATABASE"' \
    </dev/null >/dev/null 2>&1
}
db=1
for attempt in 1 2 3; do
  if query_db; then
    db=0
    break
  fi
  [[ "$attempt" -eq 3 ]] || sleep 15
done
check db-down "$db" 1800 "DB가 응답하지 않습니다. 서버에서 mysql 컨테이너를 확인하세요." "DB가 다시 응답합니다."

# 3. 디스크 사용량. DB와 백업이 같은 디스크에 있다
usage="$(df -P / | awk 'NR == 2 { sub("%", "", $5); print $5 }' || true)"
if [[ "$usage" =~ ^[0-9]+$ ]]; then
  full=0
  ((usage < 85)) || full=1
  check disk-full "$full" 21600 "디스크 사용량이 ${usage}%입니다. 서버에서 공간을 확보하세요." "디스크 사용량이 ${usage}%로 내려갔습니다."
else
  echo "디스크 사용량을 읽지 못했습니다." >&2
  failed=1
fi

# 4. 지난 확인 이후의 ERROR 로그 수. 처음 실행이면 최근 5분만 본다
now="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
since="$(cat "$STATE_DIR/since" 2>/dev/null || echo 5m)"
if logs="$(docker compose logs --no-log-prefix --since "$since" --until "$now" app 2>/dev/null)"; then
  count="$(grep -cE '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[^ ]+ +ERROR ' <<<"$logs" || true)"
  if [[ "$count" -eq 0 ]] || send "app 에러 로그 ${count}건 (지난 확인 이후). 서버에서 확인하세요."; then
    echo "$now" >"$STATE_DIR/since"
  else
    failed=1
  fi
else
  echo "로그를 읽지 못했습니다." >&2
  failed=1
fi

exit "$failed"
