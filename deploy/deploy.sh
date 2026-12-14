#!/usr/bin/env bash
# 운영 서버 배포 한 줄 스크립트 (#167, POL-OPS-05).
# 서버의 ~/poke-letter/deploy 에서 실행한다.
#
#   ./deploy.sh              main 최신을 받아 배포
#   ./deploy.sh v2026.12.18  태그나 커밋을 받아 배포 (확인한 버전만 올릴 때)
#   ./deploy.sh --rollback   직전 이미지(prev)로 되돌림
#
# GitHub Actions(.github/workflows/deploy.yml)는 SSH로 들어온다. 그 키는 authorized_keys의
# command= 설정으로 이 스크립트만 실행할 수 있고, 배포할 커밋은 SSH_ORIGINAL_COMMAND로 온다.
#
# 하는 일: 지금 이미지에 prev 이름표 → 코드 받기 → 빌드·재시작 → 응답 확인.
# 응답 확인이 실패하면 되돌리는 명령을 알려 주고 실패로 끝낸다 (자동으로 되돌리지는 않는다:
# DB 마이그레이션이 이미 적용됐을 수 있어 사람이 로그를 보고 정한다).
set -euo pipefail

cd "$(dirname "$0")"

# Actions가 보낸 값이 있으면 그것을 인자로 쓴다. 쉘 명령이 섞이지 않도록 커밋 해시·v로 시작하는 태그·--rollback만 받는다
if [[ -n "${SSH_ORIGINAL_COMMAND:-}" ]]; then
  if [[ ! "$SSH_ORIGINAL_COMMAND" =~ ^([0-9a-f]{7,40}|v[0-9][0-9A-Za-z._-]*|--rollback)$ ]]; then
    echo "허용되지 않는 요청입니다: $SSH_ORIGINAL_COMMAND" >&2
    exit 1
  fi
  set -- "$SSH_ORIGINAL_COMMAND"
fi

rollback() {
  echo "직전 이미지(prev)로 되돌립니다."
  APP_IMAGE=pokeletter-app:prev WEB_IMAGE=pokeletter-web:prev docker compose up -d --no-build
  echo "되돌렸습니다. 저장소도 직전 커밋으로 맞춰 두세요 (git log, git checkout <커밋>)."
}

if [[ "${1:-}" == "--rollback" ]]; then
  rollback
  exit 0
fi

REF="${1:-}"

# 사이트 주소는 .env에서 이 줄만 읽는다 (비밀 값은 읽지 않는다). 로컬 시험(:80)이면 localhost로 본다
SITE="$(grep -E '^SITE_ADDRESS=' .env | head -n 1 | cut -d= -f2- || true)"
if [[ -z "$SITE" || "$SITE" == :* ]]; then
  HEALTH_URL="http://localhost${SITE}/api/v1/config"
else
  HEALTH_URL="https://${SITE}/api/v1/config"
fi

echo "1/4 되돌릴 수 있게 지금 이미지에 prev 이름표를 붙입니다."
docker tag pokeletter-app:latest pokeletter-app:prev 2>/dev/null || echo "  (app 이미지가 아직 없어 건너뜁니다)"
docker tag pokeletter-web:latest pokeletter-web:prev 2>/dev/null || echo "  (web 이미지가 아직 없어 건너뜁니다)"

echo "2/4 코드를 받습니다."
git fetch --tags --prune origin
if [[ -n "$REF" ]]; then
  git checkout --detach "$REF"
else
  git checkout main
  git pull --ff-only origin main
fi
echo "  배포할 커밋: $(git log --oneline -1)"

echo "3/4 빌드하고 다시 띄웁니다. (몇 분 걸립니다. 접속이 잠깐 끊기고 로그인이 풀립니다)"
docker compose up -d --build

echo "4/4 응답을 확인합니다: ${HEALTH_URL}"
if curl -fsS -o /dev/null --retry 20 --retry-delay 3 --retry-connrefused --max-time 10 "$HEALTH_URL"; then
  docker compose ps
  echo "배포 완료. 문제가 생기면: ./deploy.sh --rollback"
else
  docker compose logs --tail 40 app || true
  echo "응답이 없습니다. 로그를 확인하고, 되돌리려면: ./deploy.sh --rollback" >&2
  exit 1
fi
