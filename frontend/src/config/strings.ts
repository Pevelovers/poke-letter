import { hasFinalConsonant } from '@/lib/text'

/**
 * 화면 문구를 한곳에 모은다 (국제화 F-I18N 대비).
 * 컴포넌트에는 문구를 직접 쓰지 않고 여기서 가져온다.
 */
export const strings = {
  /** 서비스 이름. 화면에는 BrandName으로 그린다. 다른 문구에서는 `{brand}` 자리로 쓴다 */
  appName: 'PokéLetter',
  /** 헤더 가운데 서브 타이틀. 서비스 이름(메인 타이틀)과 함께 보인다 */
  subtitle: '— 키우미집에서 맞이하는 크리스마스',
  common: {
    writingClosed: '더이상 편지를 보낼 수 없는 듯하다...',
    loading: '불러오는 중이에요',
    retry: '다시 시도',
    back: '뒤로',
    networkError: '연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.',
    revealDate: '12월 25일에 열려요',
    dDay: (days: number) => (days > 0 ? `D-${days}` : 'D-DAY'),
    revealed: '편지가 열렸어요!',
    revealing: '곧 열려요…',
    /** 트리 제목. 조사는 이름에 붙여 쓴다 (POL-TRE-02) */
    treeTitle: (nickname: string) => `${nickname}의 트리`,
    /** 헤더의 서비스 이름 옆 부제 (친구 트리 화면들) */
    treeSubtitle: (nickname: string) => `— ${nickname}의 트리`,
    /** 검색 칸 오른쪽 버튼. 누르면 모바일 키패드를 내린다 */
    confirm: '확인',
    /** 검색 칸의 지우기(X) 버튼 */
    clearInput: '지우기',
  },
  notice: {
    title: '비공식 팬 프로젝트',
    lines: [
      '{brand}는 비공식 팬 프로젝트이며 공식 서비스와 관련이 없어요.',
      '포켓몬 관련 명칭과 이미지의 권리는 각 권리자에게 있어요.',
      '비상업적으로 운영해요.',
    ],
    contact: (email: string) => `문의: ${email}`,
    fontCredit: '글꼴',
    privacyLink: '개인정보 처리방침',
    /** 처리방침 변경 예정 고지. 시행일(PRIVACY_CHANGE_AT) 전까지 링크 아래에 보인다 (처리방침 11조) */
    privacyChange:
      '2027년 1월 23일부터 개인정보 처리방침이 바뀌어요. 보관 기간이 3월 31일까지로 늘어나요.',
  },
  landing: {
    headline: '마음을 전하세요\n친구에게, 모험을 함께한 동료에게',
    popularTitle: '지금 인기 있는 포켓몬 트리',
    popularTree: (name: string) => `${name} 트리`,
    popularRecent: (count: number) => `최근 3시간 동안 편지 ${count}통`,
    popularAllTime: (count: number) => `지금까지 편지 ${count}통`,
    jumpWalker: (name: string) => `${name} 점프시키기`,
    /** 편지가 열리기까지 남은 시간(일:시:분:초) 안내. 화면 읽기용 이름이다 */
    countdownLabel: '편지가 열리기까지 남은 시간',
    /** 카운트다운 숫자 위에 보이는 문구 */
    countdownCaption: '편지 오픈까지',
    lettersCountdown: '친구, 포켓몬 편지 접수 마감까지',
    uniteCountdown: '포켓몬 유나이트 편지 접수 마감까지',
    serviceCountdown: 'PokéLetter 서비스 종료까지',
    ended: '포케레터 서비스가 종료됐어요.',
    thanks: '함께해 주셔서 고맙습니다.',
    delibird: '딜리버드',
    delibirdLabel: '딜리버드를 눌러 눈 내리게 하기',
    delibirdStopLabel: '딜리버드를 눌러 눈 그치게 하기',
    snowStopped: '눈이 그쳤다!',
    snowStarted: '눈이 내리기 시작했다!',
    /** 1단계 버튼 */
    sendLetter: '편지 보내기',
    receiveLetter: '편지 받기',
    /** 2단계: 편지 보내기를 누르면 */
    askRecipient: '누구에게 보낼까?',
    recipientPokemon: '포켓몬',
    recipientFriend: '친구',
    recipientUnite: '포켓몬 유나이트',
    back: '뒤로',
    /** 친구 단계: 친구 트리는 친구가 준 링크로만 들어간다 */
    friendGuide: '친구가 보내 준 링크로 들어오면\n바로 편지를 쓸 수 있어!',
    /** 1/31 이후 계정이 없는 사람이 로그인했을 때 (`?loginError=signup-closed`, F-ACC-08) */
    signupClosed: '편지 쓰기가 끝나서\n새 계정은 만들 수 없는 듯하다...',
  },
  /**
   * 개인정보 처리방침 (SCR-08, F-OPS-02, POL-PRV-01~07). 시행 전에 사람이 법령 의무를 확인한다 (POL-PRV-06).
   * `{brand}`는 서비스 이름, `{email}`은 설정의 문의 메일로 바뀐다
   */
  privacy: {
    title: '개인정보 처리방침',
    effectiveDate:
      '시행일: 2027년 1월 23일 (2026년 12월 23일 공지, 이전 처리방침 시행일: 2026년 12월 18일)',
    intro:
      '{brand}(이하 "서비스")는 이용자의 개인정보를 소중히 다루며, 서비스에 꼭 필요한 최소한의 정보만 처리합니다.',
    summaryTitle: '한눈에 보기',
    summary: [
      '이메일, 이름, 전화번호, 프로필 사진은 받지 않아요.',
      '트리를 만들 때 정한 닉네임과 주고받은 편지만 서버에 저장해요.',
      '모든 정보는 2027년 3월 31일까지 보관해요. 4월 1일 0시에 서비스가 끝나면 서버의 정보와 백업을 지워요. 그전에 탈퇴하면 7일 뒤에 지워요.',
    ],
    sections: [
      {
        heading: '1. 처리하는 개인정보 항목',
        items: [
          '[서버에 저장] 트리를 만드는 회원: 로그인한 소셜 서비스 종류(카카오·네이버·구글), 소셜 서비스가 주는 회원 고유 번호, 닉네임, 쓴 공용 편지, 답장을 연 기록, 편지를 신고한 기록, 탈퇴 신청 시각, 각 작성 시각',
          '[서버에 저장] 편지를 보내는 이용자(로그인 없음): 닉네임, 편지 내용, 고른 포켓몬, 작성 시각',
          '[저장하지 않고 잠깐 처리] 접속 IP 주소: 짧은 시간에 너무 많은 요청을 막는 데만 서버 메모리에서 쓰고, 마지막 요청 뒤 일정 시간이 지나면 지웁니다. 데이터베이스와 접속 기록에는 남기지 않습니다.',
          '[이용자 브라우저에 저장] 로그인 유지 쿠키, 보안(CSRF) 쿠키, 편지 임시 저장, 마지막으로 로그인한 소셜 서비스 종류 (5번 참고)',
          '소셜 서비스에서 이메일, 이름, 프로필 사진, 전화번호는 받지 않습니다.',
          '편지 본문에 이름, 연락처 같은 개인정보를 쓰지 않도록 주의해 주세요.',
        ],
      },
      {
        heading: '2. 처리 목적과 법적 근거',
        items: [
          '회원 식별, 로그인 유지, 트리 만들기와 편지 주고받기: 서비스 이용 계약의 이행 (개인정보 보호법 제15조 제1항 제4호)',
          '도배·욕설 방지와 요청 횟수 제한: 서비스 안정 운영을 위한 정당한 이익 (같은 항 제6호)',
          '서비스 이용 통계: 이용자 동의 (같은 항 제1호). 5번의 방법으로 거부할 수 있습니다.',
        ],
      },
      {
        heading: '3. 보관 기간과 파기',
        items: [
          '회원 정보와 편지: 2027년 3월 31일까지 보관하고, 4월 1일 0시(한국 시간)에 서비스를 종료하면서 서버의 데이터베이스와 백업을 삭제합니다. 개인·포켓몬 트리는 1월 31일 0시부터, 유나이트 작별 트리는 3월 23일 오전 9시부터 편지를 읽고 저장할 수만 있습니다.',
          '탈퇴한 회원: 탈퇴 신청 후 7일 동안 비활성으로 두고, 7일이 지나면 계정, 트리, 받은 편지, 쓴 공용 편지, 답장을 연 기록, 신고한 기록을 영구 삭제합니다. 7일 안에 같은 계정으로 로그인하면 탈퇴가 취소됩니다. 7일을 기다리지 않고 바로 지우기를 원하면 아래 연락처로 요청해 주세요.',
          '접속 IP 주소: 서버 메모리에서만 쓰고 최대 수 분 안에 지웁니다. 서버가 다시 시작되면 모두 사라집니다.',
          '로그인 유지 정보: 마지막 이용 후 30일, 또는 로그아웃할 때까지',
          '이용 통계: 이용 통계 서비스의 보관 기간 설정에 따릅니다 (4번 참고).',
          '문의 메일: 문의 처리를 마치면 서비스 종료일까지 보관 후 삭제합니다.',
          '이용자 브라우저에 저장된 정보는 운영자가 지울 수 없으며, 이용자가 브라우저의 사이트 데이터 삭제로 지울 수 있습니다.',
          '카카오·네이버·구글 설정에서 서비스 연결을 끊어도 서비스에 저장된 정보는 지워지지 않습니다. 정보를 지우려면 서비스의 "내 트리" 화면에서 탈퇴해 주세요.',
        ],
      },
      {
        heading: '4. 처리 위탁과 국외 이전',
        items: [
          '서비스는 개인정보를 제3자에게 제공하지 않습니다. 다만 서비스 운영을 위해 아래와 같이 처리를 맡기며, 이 과정에서 개인정보가 국외로 이전됩니다.',
          '서버 보관 — 받는 자: Oracle Corporation 및 그 계열사(Oracle Cloud Infrastructure), 연락처: https://www.oracle.com/legal/privacy/ / 국가: 일본(오사카 리전) / 항목: 1번의 [서버에 저장] 항목 / 시기와 방법: 서비스 이용 시 네트워크로 전송 / 기간: 3번의 보관 기간 / 목적: 서비스 데이터 보관과 운영',
          '이용 통계 — 받는 자: Google LLC, 연락처: https://policies.google.com/privacy / 국가: 미국 / 항목: 쿠키 식별자, 방문한 화면 주소(트리 고유 주소는 가림), 브라우저·기기 정보, 이용자가 한 행동(편지 보내기, 버튼·장식 누르기 등), 고른 포켓몬과 볼, 로그인한 제공자 종류 / 시기와 방법: 화면을 볼 때 이용자 브라우저에서 전송 / 기간: 2개월 / 목적: 이용 통계',
          '서버 보관은 서비스 제공에 꼭 필요해 거부하면 서비스를 이용할 수 없습니다. 이용 통계는 5번의 방법으로 거부할 수 있으며, 거부해도 서비스 이용에는 영향이 없습니다.',
        ],
      },
      {
        heading: '5. 쿠키와 브라우저 저장소',
        items: [
          '[필수] JSESSIONID: 로그인 유지. 마지막 이용 후 30일 또는 로그아웃까지',
          '[필수] XSRF-TOKEN: 다른 사이트가 내 계정으로 요청을 보내는 공격(CSRF) 방지',
          '[선택] 이용 통계 쿠키(Google Analytics): 브라우저 설정에서 쿠키를 차단하거나 Google Analytics 차단 부가 기능(https://tools.google.com/dlpage/gaoptout)을 설치하면 거부할 수 있습니다.',
          '[브라우저에만 저장] 편지 임시 저장(보내기에 성공하면 지움), 마지막으로 로그인한 소셜 서비스 종류, 마지막으로 작별 편지를 보낸 시각(5분 대기용), 로그인 뒤 돌아갈 화면 주소와 누른 로그인 종류(탭을 닫으면 지움). 서버로 보내지 않습니다. 공용 기기에서는 편지를 다 쓴 뒤 브라우저의 사이트 데이터를 지워 주세요.',
        ],
      },
      {
        heading: '6. 이용자와 법정대리인의 권리',
        items: [
          '이용자는 언제든지 자신의 개인정보 열람, 정정, 삭제, 처리정지를 요구하고 동의를 철회할 수 있습니다.',
          '회원은 "내 트리" 화면에서 탈퇴해 정보를 지울 수 있습니다. 화면에서 할 수 없는 요청, 로그인하지 않고 쓴 편지에 대한 요청, 읽기 전용 기간(2027년 1월 31일 이후)의 요청은 아래 연락처로 보내 주세요. 본인 확인 뒤 10일 안에 처리합니다.',
          '법정대리인이나 위임받은 사람을 통해서도 권리를 행사할 수 있습니다.',
        ],
      },
      {
        heading: '7. 만 14세 미만 이용자',
        items: [
          '서비스는 만 14세 이상의 이용을 권장합니다.',
          '만 14세 미만 이용자의 법정대리인은 아래 연락처로 아동의 정보 확인이나 삭제를 요청할 수 있습니다.',
        ],
      },
      {
        heading: '8. 개인정보의 안전성 확보 조치',
        items: [
          '모든 통신을 HTTPS로 암호화합니다.',
          '데이터베이스는 외부에서 접속할 수 없게 막고, 서버 접속은 운영자의 인증 키로만 허용합니다.',
          '비밀번호와 인증 키는 소스 코드가 아닌 서버 환경 설정에만 둡니다.',
          '요청 위조(CSRF) 방어와 요청 횟수 제한을 적용합니다.',
          '서버 기록에 편지 내용과 소셜 서비스 회원 고유 번호를 남기지 않습니다.',
        ],
      },
      {
        heading: '9. 개인정보 보호 책임자와 연락처',
        items: ['{brand} 운영자', '이메일: {email}'],
      },
      {
        heading: '10. 권익 침해 구제 방법',
        items: [
          '개인정보 침해에 대한 신고나 상담은 아래 기관에 문의할 수 있습니다.',
          '개인정보침해 신고센터: (국번 없이) 118, privacy.kisa.or.kr',
          '개인정보 분쟁조정위원회: 1833-6972, www.kopico.go.kr',
          '대검찰청: (국번 없이) 1301, www.spo.go.kr',
          '경찰청: (국번 없이) 182, ecrm.police.go.kr',
        ],
      },
      {
        heading: '11. 처리방침의 변경',
        items: [
          '이 처리방침을 바꾸면 시행 7일 전부터 서비스 화면에 알립니다. 수집 항목이나 국외 이전처럼 이용자 권리에 중요한 변경은 시행 30일 전부터 알립니다.',
          '변경 내역 (2027년 1월 23일 시행, 2026년 12월 23일 공지): 회원 정보와 편지의 보관 기간을 "2027년 3월 23일까지"에서 "2027년 3월 31일까지"로 늘리고, 삭제 시각을 4월 1일 0시(한국 시간)로 바꿨습니다. 이전 처리방침은 2026년 12월 18일부터 시행했습니다.',
        ],
      },
    ],
  },
  login: {
    /** 장면 하단 대화상자 문구 */
    prompt: '로그인 방식을 선택해주세요',
    privacyNotice: '로그인 전에 개인정보 처리방침을 확인해 주세요.',
    /** 마지막으로 쓴 제공자 버튼 아래 작은 글씨 */
    recentlyUsed: '최근 로그인',
    /** 첫 방문, 또는 이 브라우저에서 쓴 적 없는 제공자 */
    startWith: {
      google: 'Google로 시작하기',
      kakao: '카카오로 시작하기',
      naver: '네이버로 시작하기',
    },
    /** 이 브라우저에서 마지막으로 로그인한 제공자 */
    continueWith: {
      google: 'Google로 계속하기',
      kakao: '카카오로 계속하기',
      naver: '네이버로 계속하기',
    },
  },
  pokemonTree: {
    findTitle: '포켓몬 트리 찾기',
    shareTitle: '모험을 함께한 동료에게 마음을 전하세요',
    findEntry: '포켓몬 트리 찾기',
    searchLabel: '포켓몬 이름, 도감 번호',
    showAll: '전체 보기',
    searchPlaceholder: '포켓몬 이름, 초성, 도감 번호',
    popular: '인기 포켓몬',
    noResults: '찾는 포켓몬이 없어요.',
    tooManyResults: (shown: number) => `${shown}마리까지 보여 줘요. 더 자세히 검색해 보세요.`,
    letterCount: (count: number) => `편지 ${count}통`,
    treeTitle: (name: string) => `${name} 트리`,
    /** 헤더의 서비스 이름 옆 부제 */
    headerSubtitle: (name: string) => `— ${name}의 트리`,
    /** 장면 아래 대화상자의 대사. 들어올 때마다 하나를 무작위로 보여 준다 (#289) */
    idleLines: [
      (name: string) => `${name}은(는) 땅을 콕콕 찌르고 있다...`,
      (name: string) => `${name}은(는) 살포시 다가왔다!`,
      (name: string) => `${name}은(는) 기분 좋게 하품했다!`,
      (name: string) => `${name}은(는) 풀 냄새를 맡고 있다!`,
      (name: string) => `${name}은(는) 주변의 냄새를 맡고 있다`,
      (name: string) => `${name}은(는) 땅의 냄새를 킁킁거리며 맡고 있다`,
      (name: string) => `${name}은(는) 매우 기뻐하고 있다!`,
      (name: string) => `${name}은(는) 배를 콕콕 찌르기 시작했다!`,
      (name: string) => `${name}은(는) 어쩐지 행복해 보인다!`,
      (name: string) => `${name}은(는) 매우 기분이 좋아 보인다`,
      (name: string) => `${name}은(는) 쭉 함께 있고 싶은 모양이다`,
      (name: string) => `${name}은(는) 말을 걸어줘서 기쁜 듯하다!`,
      (name: string) => `${name}은(는) 기쁜 듯한 얼굴을 하고 있다!`,
    ],
    mine: '내 편지',
    mineHint: '★ 표시는 내가 보낸 편지예요.',
    lockedMessage: '편지는 12월 25일에 열 수 있어요.',
    lockedTitle: (nickname: string) => `${nickname}의 편지`,
    letterFrom: (nickname: string) => `${nickname}의 편지`,
    letterLoadFailed: '편지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
    notFoundTitle: '포켓몬을 찾을 수 없어요',
    notFoundDescription: '도감 번호를 다시 확인해 주세요.',
    backToFind: '포켓몬 트리 찾기',
    writeEntry: (name: string) => `${name}에게 편지 쓰기`,
    /** 트리 보기·쓰기 화면의 한도 안내 (POL-PUB-05, TD-27, #174) */
    quotaLeft: (left: number, limit: number) =>
      `이번 시간대에 ${left}/${limit}통 더 보낼 수 있어요.`,
    limitReached: (hour: string) => `편지를 모두 보냈어요. ${hour}에 다시 보낼 수 있어요.`,
    pokemonLimitReached: (name: string, hour: string) =>
      `${name}에게는 ${hour}에 다시 보낼 수 있어요.`,
    lettersClosed: '지금은 편지를 받지 않아요.',
    loginToWrite: '로그인하고 편지를 보내 보세요.',
  },
  unite: {
    /** 헤더 부제 (유나이트 화면만 기본 부제 대신 쓴다) */
    headerSubtitle: '— 바이바이, 포켓몬 유나이트!',
    shareTitle: '바이바이, 포켓몬 유나이트!',
    title: '포켓몬 유나이트 작별 트리',
    memories: '에오스섬에서의 추억을 함께 돌아보자!',
    description: '에오스섬에서의 추억을 모두와 공유해줘!',
    letterCount: (count: number) => `작별 편지 ${count}통`,
    countdownCaption: '포켓몬 유나이트 서비스 종료까지',
    countdownLabel: '포켓몬 유나이트 서비스 종료까지',
    empty: '아직 편지가 없어요. 첫 작별 편지를 남겨 보세요!',
    write: '작별 편지 남기기',
    stampLabel: (nickname: string) => `${nickname}의 우표`,
    letterFrom: (nickname: string) => `${nickname}의 편지`,
    loadFailed: '편지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
    back: '처음으로',
    writeTitle: '작별 편지 쓰기',
    nickname: '닉네임',
    nicknamePlaceholder: '모두에게 보일 이름',
    content: '편지',
    contentPlaceholder: '포켓몬 유나이트에게 하고 싶은 말을 적어 주세요.',
    pokemon: '주력 포켓몬',
    choosePokemon: '포켓몬을 골라 주세요',
    badNickname: '사용할 수 없는 닉네임이에요. 다른 닉네임으로 바꿔 주세요.',
    inappropriate: '전하기 어려운 표현이 있어요. 고쳐서 다시 보내 주세요.',
    tooManyRequests: (seconds?: number) =>
      seconds ? `잠시 후 다시 보내 주세요 (${seconds}초)` : '잠시 후 다시 보내 주세요.',
    pokemonGone: '고른 포켓몬을 찾을 수 없어요. 다시 골라 주세요.',
    cooldown: (left: string) => `${left} 뒤에 다시 보낼 수 있어요.`,
    send: '보내기',
    sending: '보내는 중',
    autosaved: '쓰던 내용은 이 기기에 자동 저장돼요.',
    failed: '전송하지 못했어요. 다시 시도해 주세요.',
    pickerSearchLabel: '포켓몬 이름 검색',
    pickerSearchPlaceholder: '포켓몬 이름, 초성, 도감 번호',
    pickerEmpty: '찾는 포켓몬이 없어요.',
    sentTitle: '작별 편지를 보냈어요',
    sentDialog: '추억을 나눠줘서 고마워!\n마지막까지 함께하자',
    sentDescription: '12월 25일에 모두가 읽을 수 있어요.',
    sentDescriptionRevealed: '트리에서 바로 읽을 수 있어요.',
    viewTree: '작별 트리 보기',
  },
  peek: {
    from: (nickname: string) => `${nickname}님이 보낸 포켓몬`,
    shinyName: (name: string) => `색이 다른 ${name}`,
    hint: '편지 내용은 트리 주인만 읽을 수 있어요.',
  },
  devClock: {
    now: (time: string) => `임시 시각 ${time}`,
    skipToReveal: '12/25로',
    advance: '+3시간',
    reset: '오늘로',
    sampleLetters: '샘플 편지',
  },
  messageDelete: {
    open: '삭제하기',
    title: '이 편지를 삭제할까요?',
    description: '삭제하면 되돌릴 수 없어요.',
    confirm: '삭제하기',
    cancel: '취소',
    pending: '삭제하는 중',
    failed: '삭제하지 못했어요. 잠시 후 다시 시도해 주세요.',
  },
  /** 편지 이미지 저장 (#151) */
  letterSave: {
    open: '이미지로 저장',
    title: '편지 이미지',
    making: '편지 이미지를 만드는 중이에요',
    failed: '이미지를 만들지 못했어요. 다시 시도해 주세요.',
    retry: '다시 만들기',
    spriteFailed: '포켓몬 그림을 불러오지 못했어요. 다시 시도하거나 그림 없이 저장할 수 있어요.',
    omitSprite: '그림 없이 만들기',
    prompt: '딜리버드가 편지를 건네줬다!',
    nativeHint:
      '공유창에서 이미지 저장을 선택해 주세요. 항목이 없으면 이미지를 길게 눌러 저장해 주세요.',
    download: '이미지 내려받기',
    hint: '저장이 안 되면 이미지를 길게 눌러 저장해 주세요.',
    /** 카카오톡 같은 앱 안의 브라우저 */
    inApp:
      '앱 안에서 연 화면은 내려받기가 막힐 수 있어요. 이미지를 길게 눌러 저장하거나 다른 브라우저로 열어 주세요.',
    shareFailed: '공유하지 못했어요. 이미지 내려받기나 길게 눌러 저장을 이용해 주세요.',
    imageAlt: (title: string) => `${title} 이미지`,
    /** 내가 포켓몬에게 보낸 편지의 제목 */
    to: (name: string) => `${name}에게 보낸 편지`,
    from: (nickname: string) => `보낸 사람 ${nickname}`,
  },
  /** 내 트리의 보낸 편지 목록 (#151, #406) */
  sentLetters: {
    title: '보낸 편지',
    description: '보낸 편지를 골라 보자!\n이미지로 저장할 수 있어.',
    empty: '아직 포켓몬에게 보낸 편지가 없어요.',
    locked: '12월 25일에 편지가 열리면 볼 수 있어요.',
    more: '편지 더 보기',
    item: (name: string, date: string) => `${name}에게 보낸 편지, ${date}`,
  },
  message: {
    from: (nickname: string) => `${nickname}의 편지`,
    loadFailed: '편지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
  },
  notFound: {
    title: '페이지를 찾을 수 없어요',
    description: '주소가 잘못되었거나 없어진 페이지예요.',
    home: '처음으로',
  },
  report: {
    open: '신고하기',
    title: '이 편지를 신고할까요?',
    description: '사유는 따로 받지 않아요. 신고가 여러 번 쌓이면 편지가 가려질 수 있어요.',
    confirm: '신고하기',
    cancel: '취소',
    pending: '신고하는 중',
    done: '신고했어요',
    notFound: '이미 가려졌거나 없는 편지예요.',
    failed: '신고하지 못했어요. 잠시 후 다시 시도해 주세요.',
  },
  reply: {
    pending: '답장을 쓰는 중이야. 조금만 기다려 줘!',
    unread: '새 답장',
    title: (name: string) => `${name}의 답장`,
    openFailed: '답장을 열지 못했어요. 잠시 후 다시 시도해 주세요.',
    friends: '친구 편지',
    replies: '포켓몬 답장',
    /** 내 트리의 세 번째 탭. 내가 포켓몬에게 보낸 편지 (#151) */
    sent: '보낸 편지',
    browse: '포켓몬 트리 구경하기',
  },
  pokemonWrite: {
    title: (name: string) => `${name}에게 편지 쓰기`,
    from: (nickname: string) => `보내는 사람: ${nickname}`,
    content: '편지',
    contentPlaceholder: (name: string) => `${name}에게 마음을 전해 보세요.`,
    ball: '장식 볼',
    send: '보내기',
    sending: '보내는 중',
    autosaved: '쓰던 내용은 이 기기에 자동 저장돼요.',
    inappropriate: '전하기 어려운 표현이 있어요. 고쳐서 다시 보내 주세요.',
    tooManyRequests: (seconds?: number) =>
      seconds ? `잠시 후 다시 보내 주세요 (${seconds}초)` : '잠시 후 다시 보내 주세요.',
    failed: '전송하지 못했어요. 다시 시도해 주세요.',
  },
  pokemonSent: {
    done: (name: string) => `${name}에게 편지를 보냈어요`,
    dialog: (name: string) => `${name}에게 편지를 보냈어!`,
    /** 보낸 뒤 화면에서 뛰고 있는 포켓몬을 누르면 하나를 무작위로 보여 준다. 트리의 기본 대사(`idleLines`)와 따로다 */
    cheerLines: [
      (name: string) => `${name}은(는) 기뻐서 폴짝폴짝 뛰고 있다!`,
      (name: string) => `${name}은(는) 기뻐서 덩실거리고 있다!`,
      (name: string) => `${name}은(는) 왠지 기쁜 듯이 춤추고 있다`,
      (name: string) => `${name}은(는) 주체할 수 없이 기뻐하고 있다!`,
      (name: string) => `${name}은(는) 더없이 행복해 보인다!`,
    ],
    backToTree: (name: string) => `${name} 트리 보기`,
  },
  collection: {
    open: '받은 포켓몬 보기',
    title: '받은 포켓몬',
    empty: '아직 받은 포켓몬이 없어요.',
    locked: '받은 포켓몬은 12월 25일에 열려요.',
    senders: '편지를 보낸 친구',
    back: '내 트리로 돌아가기',
  },
  me: {
    pullHint: '화면을 아래로 당겨보자\n색이 다른 포켓몬을 만나보자!',
    logout: '로그아웃',
    withdraw: {
      open: '탈퇴하기',
      title: '정말 탈퇴할까요?',
      description:
        '7일 뒤 트리와 받은 편지가\n모두 지워지고 되돌릴 수 없어요.\n7일 안에 다시 로그인하면 탈퇴가 취소돼요.',
      confirm: '탈퇴하기',
      cancel: '취소',
      pending: '탈퇴하는 중',
      failed: '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.',
      cancelledNotice: '탈퇴 신청이 취소되었어요. 다시 만나서 반가워요!',
    },
    /** 트리 만들기 화면 대화상자의 대사 */
    createDialog: '네 이름을 가르쳐 주겠니?\n바꿀 수 없으니 신중히 말해주렴',
    nicknameLabel: '닉네임',
    nicknameConfirm: '확인',
    createSubmitNamed: (nickname: string) => `${nickname}의 트리 만들기`,
    createPlaceholder: '예: 지우',
    createSubmit: '트리 만들기',
    creating: '만드는 중',
    nicknameRequired: '닉네임을 입력해 주세요.',
    /** 첫 로그인(트리 없음) 때 처리방침 확인 (필수) */
    privacyCheck: '개인정보 처리방침을 확인했어요 (필수)',
    privacyView: '보기',
    inappropriateNickname: '사용할 수 없는 표현이 있어요. 다른 닉네임을 입력해 주세요.',
    /** 1/31 이후 트리를 만들려고 할 때 장면 대화상자에 보여 준다 (403 TREE_CREATION_CLOSED, F-OPS-10) */
    treeCreationClosed: '더이상 트리를 만들 수 없는 듯하다...',
    share: '공유하기',
    shareTitle: (name: string) => `${name}에 마음을 남겨주세요`,
    copied: '링크를 복사했어요',
    copyFailed: '복사하지 못했어요. 아래 링크를 직접 복사해 주세요.',
    shareLink: '공유 링크',
    emptyTree: '아직 장식이 없어요. 링크를 공유해 보세요!',
    lockedMessage: '12월 25일에 열려요',
  },
  treeView: {
    leaveMessage: '편지 남기기',
    full: '이 트리는 장식이 가득 찼어요',
    manageMyTree: '내 트리 관리',
    home: '메인으로',
    notFoundTitle: '트리를 찾을 수 없어요',
    notFoundDescription: '링크가 잘못되었거나 트리가 삭제되었어요.',
    createMine: '내 트리 만들기',
  },
  /** 작성 화면의 랜덤 버튼 */
  random: {
    button: '랜덤',
    pokemon: '포켓몬 랜덤',
    pokemonLabel: '전체 포켓몬 중 랜덤으로 고르기',
    ball: '볼 랜덤',
    ballLabel: '볼을 랜덤으로 고르기',
  },
  write: {
    title: '편지 남기기',
    to: (treeName: string) => `${treeName}에 남기는 편지`,
    nickname: '닉네임',
    nicknamePlaceholder: '트리 주인에게 보일 이름',
    content: '편지',
    contentPlaceholder: (nickname: string) => `${nickname}에게 마음을 전해 보세요.`,
    pokemon: '포켓몬',
    choosePokemon: '포켓몬을 골라 주세요',
    ball: '장식 볼',
    send: '보내기',
    sending: '보내는 중',
    autosaved: '쓰던 내용은 이 기기에 자동 저장돼요.',
    inappropriate: '전하기 어려운 표현이 있어요. 고쳐서 다시 보내 주세요.',
    tooManyRequests: (seconds?: number) =>
      seconds ? `잠시 후 다시 보내 주세요 (${seconds}초)` : '잠시 후 다시 보내 주세요.',
    treeFull: '그사이 트리가 가득 찼어요. 쓰던 내용은 이 기기에 남아 있어요.',
    /** 쓰는 사이 1/31이 지나 편지를 받지 않을 때 (403 LETTERS_CLOSED, F-OPS-10) */
    lettersClosed: '이제 편지를 보낼 수 없어요. 쓰던 내용은 이 기기에 남아 있어요.',
    failed: '전송하지 못했어요. 다시 시도해 주세요.',
  },
  sent: {
    chosen: (pokemon: string) =>
      `${pokemon}${hasFinalConsonant(pokemon) ? '과' : '와'} 함께 보냈어요`,
    done: '편지를 보냈어요',
    dialog: (owner: string) => `${owner}에게 편지를 보냈어!`,
    description: '12월 25일에 트리 주인이 열어 볼 수 있어요.',
    readable: '트리 주인이 바로 읽을 수 있어요.',
    backToTree: '트리 보러 가기',
    backToOwnerTree: (owner: string) => `${owner} 트리 보러 가기`,
    createMine: '나도 트리 만들기',
    viewMine: '내 트리 보기',
  },
  picker: {
    searchLabel: '포켓몬 이름 검색',
    searchPlaceholder: '이름, 초성, 도감 번호',
    generation: '세대',
    generationChip: (generation: number) => `${generation}세대`,
    type: '타입',
    resetFilters: '필터 초기화',
    resultCount: (count: number) => `${count}마리`,
    empty: '찾는 포켓몬이 없어요.\n다른 이름이나 초성으로 찾아보세요.',
    selected: '선택됨',
    confirmTitle: '이 아이를 맡길까?',
    yes: '예',
    no: '아니오',
    /** 어떤 포켓몬인지 아직 모르는 장식(공개 전)의 화면 읽기 설명 */
    shinyUnknown: '색이 다른 포켓몬',
    /** 이로치면 확인 창에서 이름 앞에 붙인다. 게임 속 표현을 따른다 */
    shinyName: (name: string) => `색이 다른 ${name}`,
    loadError: '목록을 불러오지 못했어요.',
  },
  pokemonTypes: {
    normal: '노말',
    fire: '불꽃',
    water: '물',
    electric: '전기',
    grass: '풀',
    ice: '얼음',
    fighting: '격투',
    poison: '독',
    ground: '땅',
    flying: '비행',
    psychic: '에스퍼',
    bug: '벌레',
    rock: '바위',
    ghost: '고스트',
    dragon: '드래곤',
    dark: '악',
    steel: '강철',
    fairy: '페어리',
  },
  tree: {
    prevPage: '이전 장식',
    nextPage: '다음 장식',
    page: (current: number, total: number) => `${current} / ${total}`,
    /** 트리 옆을 걷는 포켓몬 묶음의 화면 읽기용 이름 (POL-CMP-08) */
    companions: '트리 옆 포켓몬',
    /** 대체 팩일 때 트리 옆 포켓몬 대신 걷는 오너먼트의 이름 (POL-CMP-07) */
    companionOrnament: '오너먼트',
  },
} as const

export type Strings = typeof strings
