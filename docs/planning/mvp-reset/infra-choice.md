# 서버 선택: GCP 무료 크레딧 vs Oracle Cloud Free Tier

> Source: Deep Interview, 2026-12-01 · 상태: **확정 — Oracle Cloud Always Free** (2026-12-01)

## 확정된 것

- **지인 인프라 대신 내 서버를 쓴다.**
- **Oracle Cloud Always Free로 결정했다 (2026-12-01).** 3/23까지 무료로 운영할 수 있고, arm64 이미지 계획과 맞는다. GCP 무료 크레딧은 90일이라 3/23까지 가지 못한다.
- A1 인스턴스를 만들 수 없을 때(재고 부족)의 대안은 GCP로 둔다.

## 조건

- 운영 기간: 2026-12-01 ~ **2027-03-23 09:00 KST** (유나이트 트리). 개인·포켓몬 트리는 1/31 종료
- 콜드 스타트 불허, 피크는 12/24~25
- 앱: Spring Boot(Java 25) + MySQL 8, 이미지는 이미 arm64 기준으로 계획됨
- 도메인 `pokeletter.duckdns.org`는 A 레코드만 바꾸면 된다

## 비교

| | GCP 무료 크레딧 | Oracle Cloud Always Free |
|---|---|---|
| 기간 | **가입일부터 90일**, $300 ([공식](https://docs.cloud.google.com/free/docs/free-cloud-features)). 12/1 가입 시 약 3/1 종료 → **3/23까지 못 감** | 기한 없음 |
| 3월 운영 | 남은 약 3주는 유료 전환 필요 (유나이트 트리만이라 부하는 작음) | 무료로 가능 |
| 사양 | 크레딧 안에서 자유. 서울 리전 사용 가능 | Ampere A1(arm64). 공식 안내 페이지는 **월 3,000 OCPU-시간 + 18,000 GB-시간 = 상시 4 OCPU / 24 GB** (2026-12-01 사용자 제공 스크린샷). 단, 2026-08부터 2 OCPU / 12 GB로 줄었다는 사용자 보고가 있어 **콘솔의 실제 한도로 최종 확인** |
| 12/25 피크 대응 | VM 크기 변경, 인스턴스 추가가 쉬움 (크레딧 소모) | 무료 한도 안에서는 늘릴 수 없음. 넘으면 유료 전환 필요 |
| DB | Cloud SQL for MySQL (크레딧 소모가 큰 편) 또는 VM 안 Docker MySQL | VM 안 Docker MySQL |
| 위험 | 크레딧·90일 소진 시 자원 정지 | ① 서울·춘천 리전 **A1 재고 부족("out of host capacity")** 보고가 많음 ② **유휴 회수:** 7일간 CPU 95번째 백분위 20% 미만이면 회수될 수 있음 → 트래픽 적은 시기에 걸릴 수 있음 ③ 무료 계정은 지원 문의 불가 |

## Oracle 상시 무료 항목 중 이 서비스에 쓰는 것 (2026-12-01, 공식 안내 페이지 스크린샷 기준)

| 항목 | 무료 범위 | 쓰임 |
|---|---|---|
| Ampere A1 (arm64) | 월 3,000 OCPU-시간, 18,000 GB-시간 (VM 1~4개로 나눠 쓸 수 있음) | **앱 + MySQL을 VM 1대에.** 나눠 쓰기보다 1대(4 OCPU / 24 GB)가 단순하다 |
| AMD VM | 2개, 각 1/8 OCPU, 1 GB | Spring Boot에는 부족하다. 쓰지 않는다 |
| 블록 볼륨 | 2개, 총 200 GB | 부트 볼륨 + MySQL 데이터 |
| 오브젝트 스토리지 | 표준 10 GB (+ 비정규 접속 10 GB, 아카이브 10 GB) | **일일 `mysqldump` 백업 보관 (IN-4).** 종료 시 함께 삭제 |
| 아웃바운드 전송 | 월 10 TB | 이미지를 직접 호스팅하지 않으므로 충분하다 |
| 로드밸런서 | 유연한 LB 1개 **10 Mbps**, Network LB | 10 Mbps는 12/25 피크에 병목이 될 수 있다. VM 1대면 LB 없이 Caddy/Nginx로 직접 받는다 |
| 모니터링·알림 | 수집 5억 데이터포인트, 알림 월 100만 건(https)·1,000건(이메일) | CPU·메모리·디스크 알림을 운영자 메일로 건다 |
| 로깅 | 월 10 GB | 앱 로그 보관 |
| Autonomous DB, NoSQL | 각 2개 / 3테이블 | **쓰지 않는다.** 앱은 MySQL 기준이고 Oracle DB로 바꿀 이유가 없다. 목록에 관리형 MySQL은 없다 → VM 안 Docker MySQL |

## 추천 근거 (AI, 2026-12-01 사용자가 Oracle로 확정)

**Oracle을 주 서버로 하되, 오늘 인스턴스 생성을 먼저 시도해 본다. 하루 안에 못 만들면 GCP로 간다.**

- 결정적인 차이는 **3/23까지 무료로 갈 수 있느냐**다. GCP는 90일이라 3월에 유료 전환이 필요하다.
- arm64 이미지 계획이 이미 있어 Oracle A1과 맞는다.
- Oracle의 두 위험은 이렇게 줄인다.
  - **재고 부족:** 바로 확인 가능하다. 오늘 만들어지면 끝이고, 안 되면 출시가 밀리지 않게 GCP로 간다.
  - **유휴 회수·피크:** 계정을 **종량제(PAYG)로 전환**하면 Always Free 자원은 그대로 무료이고, 유휴 회수 대상에서 빠지는 것으로 알려져 있다 [확인 필요]. 결제 카드가 등록되므로 **예산 알림을 꼭 건다.**
- GCP는 크레딧이 끝나는 시점 때문에, 처음부터 쓴다면 3월에 Oracle로 옮기거나 유료로 버티는 계획이 따로 필요하다.

## 다음 확인 사항

- [ ] Oracle 가입, 홈 리전 선택 (서울/춘천. 홈 리전은 나중에 못 바꾼다)
- [ ] A1 인스턴스 생성 시도, 콘솔에서 실제 무료 한도(OCPU·메모리) 확인
- [ ] PAYG 전환 여부와 유휴 회수 조건을 공식 문서에서 확인
- [ ] 12/25 예상 부하가 2 OCPU / 12 GB 한 대로 버티는지 (출시 후 부하 테스트)

## 출처

- [Oracle Always Free Resources](https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm) — 유휴 회수 기준, "out of host capacity"의 의미
- [InfoQ: Oracle Quietly Halves Free Tier Ampere A1 Compute Limits (2026-07)](https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/)
- [Oracle Free Tier 지역 재고 문제 (블로그)](https://zeupark.github.io/2025/06/24/Oracle-Free-Tier-Limitations.html)
- [Oracle Cloud Free Tier FAQ (한국어)](https://www.oracle.com/kr/cloud/free/faq/)
- [GCP 무료 체험 공식 문서](https://docs.cloud.google.com/free/docs/free-cloud-features)
