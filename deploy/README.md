# 운영 배포 (Oracle VM)

VM 1대에서 컨테이너 3개를 띄운다. 배경은 [인프라 문서](../docs/planning/infra.md)에 있다.

```
방문자 ──▶ web (Caddy, 80/443) ──┬─ /api/*, /oauth2/*, /login/oauth2/* → app (Spring Boot, 8080)
                                 ├─ /t/:treeId (공유 링크) → app (FE index.html + 미리보기 메타 태그)
                                 └─ 그 외 → FE 정적 파일 (/me 등은 index.html)
app ──▶ mysql (공식 mysql:8.4, 외부 포트 없음)
app ──▶ web:8081 (내부 전용) 에서 FE index.html을 받아 5분 동안 메모리에 둔다
```

| 컨테이너 | 이미지 | 만드는 곳 |
|---|---|---|
| `web` | FE 빌드 결과 + Caddy | `frontend/Dockerfile` |
| `app` | Spring Boot | `backend/Dockerfile` |
| `mysql` | 공식 `mysql:8.4` | 만들지 않는다. 데이터는 `mysql-data` 볼륨 |

지금은 **VM에서 저장소를 받아 직접 빌드**한다. VM이 arm64라 이미지도 arm64로 만들어진다. 배포는 `main` 병합 시 GitHub Actions가 서버의 `deploy.sh`를 실행한다(아래 "자동 배포"). 이미지 레지스트리는 쓰지 않는다.

모든 명령은 이 `deploy/` 폴더에서 실행한다.

## 처음 배포

1. VM에 Docker와 Git을 설치하고 저장소를 받는다. 운영 VM은 오사카(`ap-osaka-1`) A1 4 OCPU / 24 GB, Ubuntu 24.04 aarch64다 (#22)

   ```bash
   git clone https://github.com/Pevelovers/poke-letter.git
   cd poke-letter/deploy
   ```

2. 환경 변수 파일을 만들고 값을 채운다

   ```bash
   cp .env.example .env
   nano .env
   ```

3. 방화벽에서 80, 443(TCP)과 443(UDP)을 연다. OCI 보안 목록과 VM 안 방화벽 **둘 다** 열어야 한다. Ubuntu 이미지의 VM 안 방화벽은 맨 끝 `REJECT` 규칙보다 앞에 넣어야 한다

   ```bash
   sudo iptables -I INPUT 6 -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -p tcp --dport 443 -j ACCEPT
   sudo iptables -I INPUT 6 -p udp --dport 443 -j ACCEPT
   sudo netfilter-persistent save
   ```

4. DuckDNS의 A 레코드를 VM 공인 IP로 바꾼다. `dig +short <사이트 주소>`가 VM IP를 돌려줄 때까지 기다린 뒤 다음 단계로 간다. 그 전에 띄우면 인증서 발급이 실패하고, 반복되면 Let's Encrypt 발급 횟수 제한에 걸린다
5. 빌드하고 띄운다

   ```bash
   docker compose up -d --build
   ```

6. 포켓몬·볼 시드 데이터를 넣는다 (처음 한 번). PokéAPI에 차례로 물어보므로 십수 분 걸릴 수 있다

   ```bash
   docker compose run --rm app --spring.profiles.active=seed
   ```

   시드가 끝나면 앱을 다시 시작한다. 포켓몬·볼 목록은 처음 읽을 때 서버 메모리에 두고 재시작 전까지 DB를 다시 읽지 않는다 (#314). 시드 전에 목록 요청이 한 번이라도 오면 빈 목록이 남으므로 첫 배포에서도 다시 시작한다. 재시작하면 로그인 세션이 모두 풀린다. 나중에 포켓몬·볼을 다시 시드할 때도 같다

   ```bash
   docker compose restart app
   ```

   유나이트 포켓몬 목록은 이미지 폴더가 있어야 들어간다. 이미지는 저장소에 넣지 않으므로 Mac에서 서버로 올린 뒤 따로 넣는다

   ```bash
   # 서버
   sudo mkdir -p /srv/pokeletter/unite && sudo chown ubuntu:ubuntu /srv/pokeletter/unite
   # Mac (원본 경로 끝의 / 를 빼지 않는다)
   rsync -avz -e "ssh -i ~/.ssh/pokeletter.key" ~/Documents/pokeletter-unite-images/ ubuntu@<VM IP>:/srv/pokeletter/unite/
   # 서버 (deploy/)
   docker compose run --rm -v /srv/pokeletter/unite:/unite:ro -e UNITE_IMAGE_DIR=/unite -e SEED_TARGETS=unite app --spring.profiles.active=seed
   ```

   유나이트 목록은 서버 메모리에 두지 않으므로 유나이트만 넣었다면 앱을 다시 시작하지 않아도 된다

7. 확인한다

   ```bash
   docker compose ps
   docker compose logs -f app
   ```

   브라우저에서 사이트 주소를 열고 로그인까지 해 본다.

## 업데이트

서버에서 한 줄로 한다. 이미지에 `prev` 이름표 붙이기, 코드 받기, 빌드·재시작, 응답 확인까지 해 준다.

```bash
cd ~/poke-letter/deploy
./deploy.sh              # main 최신
./deploy.sh v2026.12.18  # 확인한 태그나 커밋만 올릴 때
./deploy.sh --rollback   # 직전 이미지(prev)로 되돌림
```

내 컴퓨터에서 접속해 바로 실행할 수도 있다: `ssh -i ~/.ssh/pokeletter.key ubuntu@<서버 IP> 'cd ~/poke-letter/deploy && ./deploy.sh'`

아래는 스크립트가 하는 일을 손으로 하는 방법이다. 스크립트가 안 될 때 쓴다.

새로 빌드하면 같은 이름(`:latest`)의 이전 이미지를 덮어쓴다. 되돌릴 수 있게 먼저 지금 이미지에 `prev` 이름을 붙인다 (POL-OPS-05).

```bash
docker tag pokeletter-app:latest pokeletter-app:prev
docker tag pokeletter-web:latest pokeletter-web:prev
git pull
docker compose up -d --build
```

바뀐 이미지의 컨테이너만 다시 뜬다. 앱이 다시 뜨는 몇 초 동안 접속이 끊기고, 로그인 세션은 서버 메모리에 있어 **모두 다시 로그인해야 한다**. 스키마 변경은 앱이 시작할 때 Flyway가 적용한다.

**배포할 때 하는 일:** DB 백업(`$HOME/pokeletter-backup/predeploy`에 최근 5개) → 지금 이미지에 `prev` 이름표 → 코드 받기 → 빌드·재시작 → API와 첫 화면(JS 파일까지) 확인. 백업이 실패하면 아무것도 바꾸지 않고 끝낸다. `--rollback`은 백업하지 않는다.

### 출시 버전 태그

확인을 마친 커밋에 태그를 달아 두면, 뒤의 배포가 꼬여도 그 버전으로 돌아갈 수 있다. `prev`는 한 단계만 되돌린다.

```bash
# 내 컴퓨터에서. 운영에 배포돼 확인한 커밋에 단다
git switch main && git pull
git tag -a v2026.12.18 -m "출시 버전" && git push origin v2026.12.18
```

되돌릴 때는 서버에서 `./deploy.sh v2026.12.18`, 또는 Actions의 "Deploy → Run workflow"에 태그를 넣는다. DB 마이그레이션은 되돌아가지 않는다.

### 배포 승인

GitHub **Settings → Environments → production → Required reviewers**에 사람을 넣으면, 병합해도 승인 전까지 배포가 기다린다. 여러 명을 넣어도 **한 명의 승인**으로 배포된다.

### Caddyfile을 바꾼 배포

`deploy/Caddyfile`은 web 이미지에 넣지 않고 compose가 붙이는 파일이다. FE가 바뀌지 않은 배포에서는 web 이미지가 같아 컨테이너가 다시 뜨지 않으므로, **Caddyfile만 바꾸면 `deploy.sh`나 자동 배포가 끝나도 새 설정이 적용되지 않는다.** 배포가 끝난 뒤 서버에서 web만 다시 띄운다.

```bash
cd ~/poke-letter/deploy
docker compose run --rm --no-deps web caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker compose up -d --force-recreate --no-deps web
```

- 첫 줄은 설정 검사다. `Valid configuration`이 아니면 둘째 줄을 실행하지 않는다. 잘못된 설정으로 web이 다시 뜨면 사이트 전체가 멈춘다
- web이 다시 뜨는 몇 초 동안 접속이 끊긴다. app은 그대로라 로그인은 유지된다. 인증서는 `caddy-data` 볼륨에 있어 다시 받지 않는다
- `caddy reload`로는 부족할 수 있다. `git checkout`이 파일을 새로 만들어, 이미 떠 있는 컨테이너는 예전 파일을 계속 볼 수 있다

다시 띄운 뒤 트리 주소가 제 곳으로 가는지 확인한다 (#416). `{treeId}`에는 실제 트리 하나의 ID를 넣는다. 로그인 없이 확인한다.

```bash
curl -sI https://pokeletter.duckdns.org/t/{treeId} | grep -iE '^HTTP|^content-type|^x-robots-tag'
curl -sI https://pokeletter.duckdns.org/t/{treeId}/write | grep -iE '^HTTP|^content-type|^x-robots-tag'
curl -sI https://pokeletter.duckdns.org/t/{treeId}/sent | grep -iE '^HTTP|^content-type|^x-robots-tag'
curl -s https://pokeletter.duckdns.org/t/{treeId} | grep -o '<meta property="og:title"[^>]*>'
```

- 세 주소 모두 `200`, `text/html`, `x-robots-tag: noindex, nofollow`여야 한다. `/write`나 `/sent`가 `401`·`application/json`이면 하위 경로가 다시 app으로 가고 있는 것이다
- 마지막 줄에 트리 주인 닉네임이 담긴 `og:title`이 나와야 한다. 없으면 `/t/{treeId}`가 app으로 가지 않고 있는 것이다 (링크 미리보기, #87)

## 자동 배포 (GitHub Actions)

`main`에 병합되고 CI(`ci.yml`)가 통과하면 `.github/workflows/deploy.yml`이 **그 커밋**을 운영 서버에 배포한다. 서버에서는 `deploy.sh`가 실행된다. Actions 탭에서 "Deploy → Run workflow"로 수동 배포(커밋·태그 지정, `--rollback`)도 할 수 있다.

- **보안:** 서버는 배포 전용 SSH 키로만 연다. 키는 서버의 `authorized_keys`에서 `command=`로 `deploy.sh`만 실행하도록 묶는다. 키가 새도 `deploy.sh` 외에는 아무것도 못 하고, `deploy.sh`는 커밋 해시·태그·`--rollback` 말고는 거절한다. 워크플로는 저장소 코드를 받아 실행하지 않고, 외부 PR에는 반응하지 않는다(`workflow_run`은 main의 CI 결과만 본다)
- **22번 포트:** GitHub 러너가 들어오므로 SSH 22번을 전체에 열어 둔다. 비밀번호 로그인은 꺼져 있고 키만 받는다
- **배포 중단:** 2026-12-23부터 자동 배포는 건너뛴다(D-06). 더 일찍 멈추려면 저장소 변수 `DEPLOY_FREEZE=true`. 수동 실행은 막지 않는다
- **설정이 없으면** 실패하지 않고 건너뛴다 (`DEPLOY_SSH_KEY`가 없을 때)
- 서버의 저장소는 배포한 커밋에 맞춰진다(분리 HEAD). 손으로 할 때는 `git pull` 대신 `./deploy.sh`를 쓴다
- FE만 바뀐 배포는 web 컨테이너만 다시 뜨므로 로그인이 유지된다. BE가 바뀌면 앱이 다시 떠서 로그인이 풀린다
- Caddyfile만 바뀐 배포는 자동으로 적용되지 않는다. 위의 "Caddyfile을 바꾼 배포"대로 web을 다시 띄운다

### 처음 한 번 준비

Mac 터미널에서 운영 서버 주소를 입력한다. 사용자 이름은 빼고 IP 또는 호스트 이름만 입력한다. 아래 명령은 같은 터미널에서 실행한다.

```bash
printf '운영 서버 주소 입력 > '
read -r DEPLOY_HOST
```

**명령은 한 줄씩 짧게 실행한다.** 긴 명령은 붙여 넣을 때 줄바꿈으로 잘려 실패한 적이 있다. 1~4는 **내 컴퓨터(맥북)** 에서, 3의 서버 확인만 서버에서 한다. 개인 키 파일 내용은 어디에도 붙여 넣지 않는다.

1. 배포 전용 키를 만든다 (비밀번호 없음)

```bash
ssh-keygen -t ed25519 -N "" -C deploy -f ~/.ssh/pokeletter-deploy
```

2. 서버의 `authorized_keys`에 넣을 줄을 파일로 만든다. `restrict`는 터미널·포트 전달·에이전트 전달을 모두 막고, `command=`는 이 키가 `deploy.sh`만 실행하게 한다. 공개 키라 화면에 나와도 된다

```bash
printf 'restrict,command="%s" %s\n' /home/ubuntu/poke-letter/deploy/deploy.sh "$(cat ~/.ssh/pokeletter-deploy.pub)" > ~/.ssh/deploy-line.txt
cat ~/.ssh/deploy-line.txt
```

3. 서버에 **백업을 만들고 추가**한다. 클립보드와 vim을 쓰지 않고 `ssh`로 바로 넣는다 (맨 앞의 빈 줄은 기존 마지막 줄과 붙는 사고를 막는다)

```bash
ssh -i ~/.ssh/pokeletter.key ubuntu@"$DEPLOY_HOST" 'cp ~/.ssh/authorized_keys ~/.ssh/authorized_keys.bak'
(echo; cat ~/.ssh/deploy-line.txt) | ssh -i ~/.ssh/pokeletter.key ubuntu@"$DEPLOY_HOST" 'cat >> ~/.ssh/authorized_keys'
ssh -i ~/.ssh/pokeletter.key ubuntu@"$DEPLOY_HOST" 'cut -c1-70 ~/.ssh/authorized_keys'
rm ~/.ssh/deploy-line.txt
```

기존 키 줄과 `restrict,command=…` 줄이 **따로** 보여야 한다. 서버에 이미 최신 `deploy.sh`가 있어야 값 검사가 동작한다(`git pull` 또는 `./deploy.sh` 한 번 실행 뒤). 확인은 일부러 잘못된 값을 보내 본다. `허용되지 않는 요청입니다: abc`가 나와야 한다

```bash
ssh -i ~/.ssh/pokeletter-deploy -o IdentitiesOnly=yes ubuntu@"$DEPLOY_HOST" abc
```

4. GitHub에 비밀 값 4개를 올린다. `-R`을 붙이면 어느 폴더에서 실행해도 된다. 개인 키는 `.pub`이 **없는** 파일이다

```bash
gh secret set DEPLOY_SSH_KEY --env production -R Pevelovers/poke-letter < ~/.ssh/pokeletter-deploy
gh secret set DEPLOY_HOST --env production -R Pevelovers/poke-letter --body "$DEPLOY_HOST"
gh secret set DEPLOY_USER --env production -R Pevelovers/poke-letter --body ubuntu
```

`DEPLOY_KNOWN_HOSTS`는 가짜 서버로 가는 것을 막는 서버 신원 값이다. **먼저 지문을 확인**한다. 서버에서 처음 접속할 때 보이는(또는 서버에서 `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`로 보는) 지문과 같아야 한다

```bash
ssh-keyscan -t ed25519 "$DEPLOY_HOST" 2>/dev/null | ssh-keygen -lf -
ssh-keyscan -t ed25519 "$DEPLOY_HOST" 2>/dev/null | gh secret set DEPLOY_KNOWN_HOSTS --env production -R Pevelovers/poke-letter
gh secret list --env production -R Pevelovers/poke-letter
```

5. 확인: Actions 탭 → Deploy → Run workflow (또는 `gh workflow run deploy.yml -R Pevelovers/poke-letter`). 초록색이면 준비 끝이다. 이후 `main` 병합마다 자동으로 배포된다

### 키를 바꾸거나 자동 배포를 끄려면

- 끄기: 저장소 변수 `DEPLOY_FREEZE=true` (`gh variable set DEPLOY_FREEZE --body true`)
- 완전히 끊기: 서버 `authorized_keys`에서 `github-actions-deploy` 줄 삭제
- 키 교체: 위 순서를 다시 하고 옛 줄을 지운다

## 롤백

새 버전에 문제가 있으면 직전 이미지로 띄운다. 빌드하지 않고 `prev` 이미지를 그대로 쓴다.

```bash
APP_IMAGE=pokeletter-app:prev WEB_IMAGE=pokeletter-web:prev docker compose up -d --no-build
```

- 저장소도 직전 커밋으로 맞춰 둔다 (`git checkout <커밋>`). 다음 `up --build` 때 문제 버전이 다시 빌드되지 않게 한다
- **DB 마이그레이션은 되돌아가지 않는다.** 새 버전이 Flyway 마이그레이션을 적용했다면, 이전 앱이 새 스키마에서 시작하는지(`ddl-auto: validate`) 로그로 확인한다. 실패하면 백업에서 복구해야 하므로 마이그레이션이 든 배포는 직전에 백업을 받는다
- 쓰지 않는 이미지가 쌓이면 `docker image prune`으로 지운다. `prev`처럼 이름이 붙은 이미지는 지워지지 않는다

## 백업과 복구

스크립트는 서버의 `deploy/`에서 실행한다. 백업 파일에는 개인정보가 들어 있어 소유자만 읽게 만든다.

### 백업

```bash
./backup.sh                  # $HOME/pokeletter-backup 에 저장하고 최근 7개만 남긴다
```

매일 새벽 4시 30분(KST, 탈퇴 계정 삭제가 끝난 뒤)에 돌린다. 서버 시간대를 `timedatectl`로 먼저 확인한다. 아래는 서버가 UTC일 때다. `crontab -e`(vim)에 넣는다.

```
30 19 * * * cd $HOME/poke-letter/deploy && ./backup.sh >> $HOME/pokeletter-backup.log 2>&1
```

**VM 밖 보관 (IN-4):** VM을 잃으면 VM 안의 백업도 잃는다. 지금은 아래의 Mac 받기로 대신하고 버킷은 쓰지 않는다 (2026-12-22). 버킷을 쓰려면 OCI 콘솔에서 비공개 버킷을 만들고, **쓰기 전용** 사전 인증 요청(대상: 버킷, "객체 쓰기 허용", 만료 2027-03-31)을 만들어 그 URL(`/o/`로 끝남)을 `.env`의 `BACKUP_UPLOAD_URL`에 넣는다. 버킷에는 7일 뒤 삭제하는 수명 주기 규칙을 건다. URL은 비밀이다.

**운영자 Mac으로 매일 받기 (2026-12-22, 지금 쓰는 방식):** 버킷 대신 Mac이 매일 서버의 백업을 받아 온다. 서버가 아니라 **Mac의 저장소 폴더에서** 실행한다.

먼저 Mac의 `~/.ssh/config`에 다음 항목을 추가한다. `<서버 주소>`는 실제 주소로 바꾼다. 예약 백업도 이 별칭을 사용한다.

```sshconfig
Host pokeletter-backup
    HostName <서버 주소>
```

설치 전에 `ssh -i ~/.ssh/pokeletter.key ubuntu@pokeletter-backup true`로 접속을 확인한다. 처음 보는 서버 지문은 운영 서버의 지문과 대조한다. 한 번만 다른 주소로 받으려면 `PULL_HOST=ubuntu@호스트명 deploy/pull-backup.sh`를 실행한다. 설치할 때 지정한 환경 변수는 예약 실행에 전달되지 않는다.

```bash
deploy/pull-backup.sh --install    # 매일 09:00에 받도록 launchd에 건다. 설치하면서 한 번 바로 받는다
deploy/pull-backup.sh              # 지금 한 번만 받는다
deploy/pull-backup.sh --uninstall  # launchd에서 뺀다 (받은 파일은 남는다)
```

- 받는 곳은 `~/pokeletter-backup/db`이고 최근 14개를 남긴다. 로그는 `~/pokeletter-backup/pull.log`
- Mac이 09:00에 잠들어 있었으면 깨어난 뒤 받는다. 받기에 실패하거나, 서버의 가장 최근 백업이 2일보다 오래됐으면(서버 cron이 멈춤) 알림 센터에 알린다
- **`~/Documents`, `~/Desktop`, iCloud·Dropbox 폴더에는 받지 않는다.** iCloud 데스크탑·문서 동기화가 켜져 있으면 개인정보가 든 백업이 iCloud로 올라간다. 스크립트가 이런 폴더를 거절한다
- 설치하면 스크립트가 `~/.local/bin/pokeletter-pull-backup.sh`로 복사된다. 스크립트를 고친 뒤에는 `--install`을 다시 실행한다

### 복구

```bash
./restore.sh ~/pokeletter-backup/<파일>.sql.gz   # 확인 문구 restore 를 입력한다
```

VM을 잃었으면 새 서버를 띄운 뒤 Mac에 받아 둔 파일을 올려서 실행한다: `scp -i ~/.ssh/pokeletter.key ~/pokeletter-backup/db/<파일>.sql.gz ubuntu@<서버 IP>:pokeletter-backup/`

지금 상태를 먼저 백업한 뒤, 앱을 내리고 DB를 새로 만들어 파일을 넣고 앱을 다시 띄운다. **백업 뒤에 쓰인 편지는 사라진다.** 앱이 다시 떠서 로그인 세션도 모두 끊긴다. 백업보다 새 마이그레이션이 있으면 앱이 시작할 때 다시 적용한다.

### 출시 전 테스트 데이터 삭제

QA가 끝난 뒤 출시 직전에 한 번 한다. 계정, 트리, 모든 편지, 신고, 답장을 연 기록을 지우고 시드 데이터는 남긴다. 2026-12-18이 지나면 실행되지 않는다.

1. 친구들에게 QA가 끝났고 데이터를 지운다고 알린다
2. `./reset-test-data.sh` → 지금 개수를 확인하고 `delete all`을 입력한다. 지우기 전에 백업을 만든다
3. 지운 뒤 개수가 0이고 시드 데이터(캐릭터, 볼, 유나이트, 답장 문구)가 남았는지 본다
4. 사이트에서 유나이트 트리가 비어 있고, 로그인하면 닉네임부터 다시 정하는지 확인한다
5. 테스트 데이터가 든 백업(이 단계까지의 파일)은 출시 뒤 지운다

### 서비스 종료 때

3/23 09:00 KST에는 유나이트 편지 접수만 닫고 3/31까지 열람과 저장을 유지한다. 4/1 00:00 KST에 종료 안내 정적 페이지로 전환한 뒤 DB와 함께 VM의 백업 폴더, Mac에 내려받은 파일, 버킷의 객체를 모두 지운다 (PV-4). Mac에서는 `deploy/pull-backup.sh --uninstall`로 자동 받기를 끄고 `~/pokeletter-backup`을 지운다.

## 포켓몬 답장을 쓰는 중으로 전환하기 (#380, #381)

서버의 `ready`와 화면의 쓰는 중 안내가 모두 배포된 뒤에만 전환한다. 구버전 서버는 공통 문구가 없으면 500을 반환한다. 운영 DB에서 먼저 아래 조회만 실행한다. 첫 결과가 한 줄인지 확인하고 **복원 SQL을 VM 밖에 별도로 저장한다**. 결과가 없거나 여러 줄이면 전환을 멈추고 공통 문구부터 확인한다.

```sql
SELECT id, text, CONCAT('INSERT INTO reply_texts (dex_no, text) SELECT NULL, ',
  'CONVERT(0x', HEX(text), ' USING utf8mb4) WHERE NOT EXISTS ',
  '(SELECT 1 FROM reply_texts WHERE dex_no IS NULL);') AS restore_sql
FROM reply_texts WHERE dex_no IS NULL ORDER BY id;

-- 숨기지 않은 편지가 있지만 아직 고유 문구가 없는 포켓몬
SELECT DISTINCT l.dex_no FROM public_letters l
LEFT JOIN reply_texts t ON t.dex_no = l.dex_no
WHERE l.hidden = FALSE AND t.id IS NULL ORDER BY l.dex_no;
```

12/24 23:59 KST까지 백업한 공통 문구를 제거한다. 아래 두 번째 조회가 0이고 삭제한 행이 한 줄일 때만 같은 세션에서 `COMMIT;`을 실행한다. 다르면 `ROLLBACK;`한다.

```sql
START TRANSACTION;
DELETE FROM reply_texts WHERE dex_no IS NULL;
SELECT ROW_COUNT() AS removed;
SELECT COUNT(*) AS remaining FROM reply_texts WHERE dex_no IS NULL;
```

고유 문구를 추가하면 다음 요청부터 읽을 수 있다. 작성이 늦어지거나 구버전으로 되돌릴 때는 저장해 둔 `restore_sql`을 먼저 실행한다. 늦어도 2027-01-31 00:00 KST에 복원하고 첫 조회로 공통 행이 한 줄인지 확인한다. 앱 재시작은 필요 없다.

## 디스코드 알림

`alert.sh`가 API 응답, DB 응답, 디스크 사용량, app의 ERROR 로그, 신고로 자동 숨김된 편지를 확인해 디스코드로 알린다 (#345, #347, #376). 로그 내용은 보내지 않고 건수만 보낸다. 서버 지표 기록(#122)과는 별개다.

1. 디스코드에서 채널 편집 → 연동 → 웹후크 → 새 웹후크 → URL 복사
2. 서버의 `deploy/.env`에 `DISCORD_WEBHOOK_URL=<복사한 URL>`을 넣는다. URL은 비밀이므로 커밋하거나 대화방에 붙이지 않는다
3. 시험 메시지를 보낸다

```bash
cd ~/poke-letter/deploy && ./alert.sh --test
```

4. `crontab -e`(편집기는 vim)를 열고 아래 줄을 넣으면 5분마다 확인한다

```
*/5 * * * * $HOME/poke-letter/deploy/alert.sh >> $HOME/pokeletter-alert.log 2>&1
```

| 메시지 | 뜻 | 다시 알림 |
|---|---|---|
| 서비스가 응답하지 않습니다 | 웹이나 앱 문제 | 30분마다 |
| DB가 응답하지 않습니다 | mysql 문제. `docker compose ps`, `docker compose logs mysql` | 30분마다 |
| 디스크 사용량이 N%입니다 | 85% 이상. `df -h /`, `docker image prune` | 6시간마다 |
| app 에러 로그 N건 | `docker compose logs app \| grep ERROR` | 새 에러가 있을 때 |
| 포켓몬 편지 N번이 신고 5건으로 숨겨졌습니다 | 신고 5건으로 자동 숨김(POL-RPT-02). 유나이트 편지도 같다. 아래 "신고로 숨겨진 편지 확인" | 편지마다 한 번 |

- 앞의 세 가지는 정상으로 돌아오면 한 번 더 알린다
- 재배포하면 컨테이너가 새로 만들어져, 직전 확인 뒤부터 재배포 전까지의 에러는 세지 못한다
- **서버가 통째로 꺼지면 알림도 오지 않는다.** 외부 접속 감시 서비스로 보완한다

### 신고로 숨겨진 편지 확인 (#376)

알림에는 편지 종류와 번호만 있다. 내용, 닉네임, 신고한 사람은 보내지 않는다. 숨김 조건은 `hidden`이 참이고 운영자 확인(`reviewed_at`)이 없으며 신고가 5건 이상인 편지다. 운영자가 직접 숨긴 편지(확인 시각이 있거나 신고 5건 미만)는 알리지 않는다.

- 같은 편지는 한 번만 알린다. 알린 편지는 `$HOME/.pokeletter-alert/hidden-letters`에 적는다. 보내지 못하면 적지 않아 5분 뒤 다시 보낸다
- 숨김을 되돌리면 목록에서 빠진다. 확인 시각 없이 되돌렸다가 다시 숨겨지면 또 알린다
- 한 번에 많이 숨겨지면 종류마다 번호 20개까지 적고 "외 N통"으로 줄인다
- DB가 응답하지 않으면 이 확인은 건너뛴다 (DB 알림이 따로 간다). 조회는 읽기 전용 세션에서 한다

알림을 받으면 서버의 `deploy/`에서 DB에 접속해 내용을 보고 정한다. `--safe-updates`는 `WHERE` 없는 `UPDATE`·`DELETE`를 막는다.

```bash
docker compose exec -e LANG=C.UTF-8 mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -u root --safe-updates --default-character-set=utf8mb4 "$MYSQL_DATABASE"'
```

장난 신고면 되돌리면서 확인 시각을 적는다. 확인한 편지는 신고가 더 쌓여도 다시 숨겨지지 않는다 (POL-RPT-03).

```sql
SELECT id, content, created_at FROM public_letters WHERE id = 9001;   -- 유나이트는 unite_letters
UPDATE public_letters SET hidden = FALSE, reviewed_at = NOW(6) WHERE id = 9001;
```

## 공유 링크 미리보기 확인

`/t/*`는 app이 FE `index.html`에 트리별 메타 태그를 끼워 돌려준다 (#87). app과 web은 같은 커밋에서 함께 빌드되므로 따로 순서를 맞출 필요는 없다. app만 #87 이전 버전으로 되돌리면 공유 링크가 빈 화면이 되니, 되돌릴 때는 Caddyfile의 `handle /t/*` 블록도 함께 지운다.

배포한 뒤 아래를 확인한다. `<트리ID>`는 실제 트리의 공유 링크에서 가져온다.

```bash
# og:title이 "<닉네임>의 트리에 마음을 남겨주세요"이고, FE 스크립트(/assets/...)가 들어 있어야 한다
curl -s https://<사이트 주소>/t/<트리ID> | grep -E 'og:title|/assets/'
# 검색 제외 헤더가 있어야 한다: x-robots-tag: noindex, nofollow
curl -sI https://<사이트 주소>/t/<트리ID> | grep -i x-robots-tag

# 8081은 밖에서 닿지 않아야 한다 (연결 실패가 정상)
curl -m 5 http://<사이트 주소>:8081/
```

브라우저로 같은 링크를 열면 트리 화면이 떠야 한다. app 로그에 `FE index.html을 받지 못해`가 계속 남으면 web의 8081 블록이나 `FE_INDEX_URL`(기본 `http://web:8081/index.html`)을 확인한다. FE를 다시 배포하면 app은 5분 안에 새 index.html을 받는다.

## 이용 통계 (GTM → GA4)

FE는 이벤트를 `dataLayer`에 넣기만 한다(기능 정의서 F-ANL). GA4로 보내는 설정은 GTM에서 한 번 한다. 계정에는 2단계 인증을 켠다.

1. [Google Analytics](https://analytics.google.com)에서 속성과 웹 데이터 스트림을 만들고 측정 ID(`G-...`)를 적는다
   - 데이터 보관 기간: **2개월**
   - 데이터 스트림의 **향상된 측정은 끈다.** 켜 두면 GA가 트리 ID가 든 주소를 직접 읽는다
2. [Google Tag Manager](https://tagmanager.google.com)에서 웹 컨테이너를 만들고 ID(`GTM-...`)를 적는다
3. 변수 → 새 "데이터 영역 변수"를 만든다. 이름과 키를 같게 한다: `page_location`, `page_path`, `page_referrer`, `page_title`, `target_type`, `letter_kind`, `pokemon_dex_no`, `pokemon_name`, `ball_id`, `provider`, `method`, `pick`, `source`, `place`, `page_number`, `error_code`, `button_id`
4. 태그 "Google 태그": 태그 ID는 측정 ID. 구성 설정에 `send_page_view`=`false`, `page_location`·`page_referrer`·`page_title`은 3의 변수를 넣는다. 트리거는 Initialization - All Pages
5. 트리거 "맞춤 이벤트": 이벤트 이름 `.+`, **정규 표현식 사용**. "일부 맞춤 이벤트"를 골라 조건을 `Event` "정규 표현식과 일치하지 않음" `^gtm\.`로 둔다
6. 태그 "Google 애널리틱스: GA4 이벤트": 측정 ID, 이벤트 이름 `{{Event}}`, 이벤트 매개변수에 3의 변수를 모두 넣는다. 단, `source`는 매개변수 이름을 `select_source`로 바꿔 넣는다(값은 `{{source}}`). GA4가 `source`를 유입 경로로 해석하기 때문이다. 트리거는 5
7. "미리보기"로 확인한 뒤 **제출(게시)** 한다
8. 서버 `deploy/.env`에 `GTM_ID=GTM-...`를 넣고 web을 다시 빌드한다: `docker compose up -d --build web`
9. GA4 관리 → 맞춤 정의에서 `pokemon_name`, `pokemon_dex_no`, `target_type`, `button_id`, `error_code` 등을 **맞춤 측정기준(이벤트 범위)**으로 등록한다. 등록하기 전의 값은 보고서에 나오지 않는다

## 로컬에서 시험

`.env`에서 아래처럼 바꾸면 HTTP로 뜬다. OAuth 앱에 등록된 로컬 콜백 주소(`http://localhost:8080/login/oauth2/code/{provider}`)에 맞춰 8080 포트를 쓴다. 개발용 `bootRun`이 8080을 쓰고 있으면 먼저 끈다.

```
SITE_ADDRESS=:80
HTTP_PORT=8080
SESSION_COOKIE_SECURE=false
```

OAuth 키는 `backend/.env`의 값을 그대로 넣으면 된다.

```bash
docker compose up -d --build
```

아래 주소를 연다.

```
http://localhost:8080
```

끝나면 `docker compose down`으로 내린다 (`-v`를 붙이면 DB 데이터도 지워진다).

## 배경·트리 그림

랜딩의 배경(키우미집 마당 낮·밤)과 트리(낮·밤) 그림은 게임 그래픽이라 공개 저장소에 넣지 않는다 (#200). 서버 폴더 `/srv/pokeletter/art-temp`(`.env`의 `ART_IMAGE_HOST_DIR`, 없으면 이 기본값)에 두면 web이 `/art-temp/*`로 내려준다. 파일이 없으면 404이고, FE는 배경을 풀색 바탕으로, 트리를 예전 눈 덮인 트리로 대신 그린다.

필요한 파일: `page-bg-day.png`, `page-bg-night.png`, `tree-day.png`, `tree-night.png` (로컬 `frontend/public/art-temp/`)

내 컴퓨터에서 올린다. 폴더를 먼저 만든다:

```bash
ssh -i ~/.ssh/pokeletter.key ubuntu@<서버 IP> 'sudo mkdir -p /srv/pokeletter/art-temp && sudo chown ubuntu /srv/pokeletter/art-temp'
```

```bash
cd frontend/public/art-temp
rsync -av -e "ssh -i ~/.ssh/pokeletter.key" page-bg-day.png page-bg-night.png tree-day.png tree-night.png ubuntu@<서버 IP>:/srv/pokeletter/art-temp/
```

```bash
# 확인: 200이 나와야 한다
curl -sI https://<사이트 주소>/art-temp/page-bg-day.png | head -1
```

- 그림을 바꾸면 rsync로 다시 올린다. web을 다시 띄울 필요는 없다. 브라우저 캐시가 1일이라 같은 이름으로 바꾼 그림은 늦게 반영된다
- **서버를 옮길 때 이 폴더도 함께 옮긴다.** 저장소에 없으므로 clone만으로는 복구되지 않는다

## 유나이트 이미지

유나이트 포켓몬 이미지는 공개 저장소에 넣지 않는다 (#93). 서버 폴더 `/srv/pokeletter/unite`(`.env`의 `UNITE_IMAGE_HOST_DIR`)에 `full/`, `stamp/`로 두면 web이 `/unite/*`로 내려준다. 파일이 없으면 404이고 FE는 기본 오너먼트로 대신 보여 준다.

```bash
# 확인: 200이 나와야 한다
curl -sI https://<사이트 주소>/unite/full/absol.webp | head -1
```

- 이미지를 바꾸거나 더하면 rsync로 다시 올린다. web을 다시 띄울 필요는 없다. 브라우저 캐시가 7일이라 **같은 파일 이름으로 바꾼 이미지**는 늦게 반영된다
- **서버를 옮길 때 이 폴더도 함께 옮긴다.** 저장소에 없으므로 clone만으로는 복구되지 않는다
- 로컬 개발: `frontend/public/unite/`에 같은 구조로 두면 Vite가 `/unite/*`로 내려준다 (커밋되지 않게 `.gitignore`에 있다)

## 주의

- **`docker compose down -v`는 DB 데이터와 인증서를 지운다.** 운영에서는 쓰지 않는다
- `.env`는 커밋하지 않는다
- 백업(`mysqldump` → 오브젝트 스토리지)은 별도 작업이다 (IN-4)
