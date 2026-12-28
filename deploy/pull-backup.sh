#!/usr/bin/env bash
# 운영 서버의 DB 백업을 운영자 Mac으로 받아 온다 (#23, IN-4). VM을 잃어도 백업이 남게 한다.
# 서버가 아니라 Mac에서 실행한다.
#
#   deploy/pull-backup.sh              # 지금 한 번 받는다
#   deploy/pull-backup.sh --install    # 매일 09:00에 받도록 launchd에 건다 (Mac이 자고 있었으면 깨어난 뒤 받는다)
#   deploy/pull-backup.sh --uninstall  # launchd에서 뺀다. 받은 파일은 지우지 않는다
#
# 환경 변수 (모두 선택)
#   PULL_HOST  서버 (기본 ubuntu@pokeletter-backup, ~/.ssh/config에 별칭 설정)
#   PULL_KEY   SSH 키 (기본 ~/.ssh/pokeletter.key)
#   PULL_DIR   받을 폴더 (기본 ~/pokeletter-backup/db). iCloud·Dropbox 등 동기화 폴더는 거절한다
#   PULL_KEEP  남길 개수 (기본 14)
set -euo pipefail

HOST="${PULL_HOST:-ubuntu@pokeletter-backup}"
KEY="${PULL_KEY:-$HOME/.ssh/pokeletter.key}"
DIR="${PULL_DIR:-$HOME/pokeletter-backup/db}"
KEEP="${PULL_KEEP:-14}"
LABEL="kr.pokeletter.pull-backup"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
INSTALLED="$HOME/.local/bin/pokeletter-pull-backup.sh"
NAME_RE='^pokeletter-[0-9]{8}-[0-9]{6}\.sql\.gz$'

notify() {
  # 실패는 로그만 보면 놓치기 쉬워 알림 센터에도 띄운다
  osascript -e "display notification \"$1\" with title \"PokeLetter 백업\"" >/dev/null 2>&1 || true
}

case "${1:-}" in
  --install)
    mkdir -p "$(dirname "$INSTALLED")" "$(dirname "$PLIST")"
    install -m 700 "$0" "$INSTALLED"
    # launchd는 ~를 풀지 않으므로 절대 경로로 쓴다
    cat >"$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$INSTALLED</string></array>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$HOME/pokeletter-backup/pull.log</string>
  <key>StandardErrorPath</key><string>$HOME/pokeletter-backup/pull.log</string>
</dict>
</plist>
EOF
    mkdir -p "$HOME/pokeletter-backup" && chmod 700 "$HOME/pokeletter-backup"
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$PLIST"
    echo "설치 완료: 매일 09:00, 로그 $HOME/pokeletter-backup/pull.log"
    exit 0
    ;;
  --uninstall)
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST" "$INSTALLED"
    echo "launchd에서 뺐다. 받은 백업은 $DIR 에 남아 있다"
    exit 0
    ;;
  "") ;;
  *) echo "알 수 없는 옵션: $1" >&2; exit 2 ;;
esac

trap 'notify "백업 받기 실패. ~/pokeletter-backup/pull.log 를 확인하세요"' ERR

# 백업에는 개인정보가 들어 있다. 동기화 폴더로 흘러가지 않게 막는다
case "$DIR" in
  "$HOME/Documents"* | "$HOME/Desktop"* | *"Mobile Documents"* | *"CloudStorage"* | *Dropbox*)
    echo "거절: $DIR 는 클라우드와 동기화될 수 있는 폴더다" >&2
    exit 1
    ;;
esac

umask 077
mkdir -p "$DIR"
chmod 700 "$DIR"

echo "$(date '+%F %T') 받기 시작"
rsync -a -e "ssh -i $KEY -o BatchMode=yes -o ConnectTimeout=20" \
  --include='pokeletter-*.sql.gz' --exclude='*' "$HOST:pokeletter-backup/" "$DIR/"

newest=$(ls -1 "$DIR" | grep -E "$NAME_RE" | sort -r | head -n 1 || true)
if [[ -z "$newest" ]]; then
  echo "받은 백업이 없다" >&2
  false
fi
# 깨진 파일을 정상 백업으로 믿지 않는다
gzip -t "$DIR/$newest"

# 서버 백업이 멈췄으면 알린다 (파일 이름의 날짜가 2일보다 오래됨)
newest_day=${newest:11:8}
if [[ "$newest_day" < "$(date -v-2d +%Y%m%d)" ]]; then
  echo "경고: 가장 최근 백업이 $newest_day 이다. 서버의 backup.sh cron을 확인한다" >&2
  notify "서버 백업이 $newest_day 이후 멈춘 것 같아요"
fi

# 오래된 것부터 지운다. 이 형식의 이름만 대상이다
ls -1 "$DIR" | grep -E "$NAME_RE" | sort -r | tail -n +"$((KEEP + 1))" |
  while read -r old; do rm -f "$DIR/$old"; done

echo "$(date '+%F %T') 받기 완료: $newest ($(ls -1 "$DIR" | grep -cE "$NAME_RE")개 보관)"
