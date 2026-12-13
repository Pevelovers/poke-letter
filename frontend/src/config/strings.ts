import { hasFinalConsonant } from '@/lib/text'

/**
 * 화면 문구를 한곳에 모은다 (국제화 F-I18N 대비).
 * 컴포넌트에는 문구를 직접 쓰지 않고 여기서 가져온다.
 */
export const strings = {
  /** 서비스 이름. 화면에는 BrandName으로 그린다. 다른 문구에서는 `{brand}` 자리로 쓴다 */
  appName: 'PokéLetter',
  common: {
    loading: '불러오는 중이에요',
    retry: '다시 시도',
    back: '뒤로',
    networkError: '연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.',
    revealDate: '12월 25일에 열려요',
    dDay: (days: number) => (days > 0 ? `D-${days}` : 'D-DAY'),
    revealed: '메시지가 열렸어요!',
    /** 트리 제목. 닉네임과 '의' 사이를 띄운다 (POL-TRE-02) */
    treeTitle: (nickname: string) => `${nickname} 의 트리`,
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
  },
  landing: {
    headline: '친구에게 포켓몬과 함께\n크리스마스 메시지를 받아 보세요',
    description: '트리를 만들고 링크를 공유하면, 친구들이 포켓몬과 메시지를 담은 볼을 달아 줘요.',
    start: '내 트리 만들기',
    myTree: '내 트리 보기',
  },
  /**
   * 개인정보 처리방침 (SCR-08, F-OPS-02, POL-PRV-01~07). 시행 전에 사람이 법령 의무를 확인한다 (POL-PRV-06).
   * `{brand}`는 서비스 이름, `{email}`은 설정의 문의 메일로 바뀐다
   */
  privacy: {
    title: '개인정보 처리방침',
    effectiveDate: '시행일: 2026년 12월 18일',
    intro:
      '{brand}(이하 "서비스")는 이용자의 개인정보를 소중히 다루며, 필요한 최소한의 정보만 처리합니다.',
    sections: [
      {
        heading: '1. 처리하는 개인정보 항목',
        items: [
          '트리를 만드는 회원: 로그인한 소셜 서비스 종류(카카오·네이버·구글), 소셜 서비스가 주는 회원 고유 번호, 닉네임, 쓴 공용 편지, 답장을 연 기록, 탈퇴 신청 시각, 각 작성 시각',
          '편지를 보내는 이용자(로그인 없음): 닉네임, 편지 내용, 고른 포켓몬, 작성 시각',
          '소셜 서비스에서 이메일, 이름, 프로필 사진, 전화번호는 받지 않습니다.',
          '서비스 이용 과정에서 접속 IP 주소, 브라우저 정보, 쿠키, 방문 기록이 자동으로 생성될 수 있습니다. IP 주소는 짧은 시간에 너무 많은 요청을 막는 데만 서버 메모리에서 쓰고 저장하지 않습니다.',
        ],
      },
      {
        heading: '2. 처리 목적',
        items: [
          '회원 식별과 로그인 유지, 트리와 편지 제공',
          '부정 이용(도배, 욕설) 방지',
          '서비스 이용 통계 분석과 개선',
        ],
      },
      {
        heading: '3. 보관 기간과 파기',
        items: [
          '모든 정보는 서비스 종료일인 2027년 3월 23일까지 보관하고, 종료 시 데이터베이스와 백업을 모두 삭제합니다. 2027년 1월 31일부터는 읽기 전용으로 보관만 합니다.',
          '탈퇴를 신청하면 7일 동안 계정을 비활성으로 두고, 7일이 지나면 계정, 트리, 받은 편지, 쓴 공용 편지, 답장을 연 기록을 영구 삭제합니다. 7일 안에 같은 계정으로 로그인하면 탈퇴가 취소됩니다.',
          '카카오·네이버·구글 설정에서 서비스 연결을 끊어도 서비스에 저장된 정보는 지워지지 않습니다. 정보를 지우려면 서비스의 "내 트리" 화면에서 탈퇴해 주세요.',
        ],
      },
      {
        heading: '4. 개인정보의 국외 이전',
        items: [
          '서비스 서버: Oracle Corporation의 클라우드(일본 오사카 리전)에 위 1번의 모든 항목을 저장합니다. 이용 시점에 네트워크로 전송되며, 3번의 보관 기간 동안 보관합니다.',
          '이용 통계: Google LLC(미국)의 Google Analytics로 쿠키 식별자, 방문 기록, 브라우저 정보가 이용 시점에 전송되며, 2개월 동안 보관됩니다. 트리 주소의 고유 ID는 가려서 보냅니다.',
          '글꼴: 구글 로그인 버튼의 글꼴을 Google Fonts(Google LLC, 미국)에서 받으며, 이때 접속 IP 주소가 전송됩니다.',
          '국외 이전을 원하지 않으면 서비스를 이용하지 않거나 탈퇴할 수 있습니다. 이용 통계 수집은 아래 5번의 방법으로 거부할 수 있습니다.',
        ],
      },
      {
        heading: '5. 쿠키와 브라우저 저장소',
        items: [
          '로그인 상태 유지를 위해 세션 쿠키를 씁니다.',
          '이용 통계를 위해 Google Analytics 쿠키를 씁니다. 브라우저 설정에서 쿠키를 차단하거나 Google Analytics 차단 부가 기능(https://tools.google.com/dlpage/gaoptout)을 설치하면 거부할 수 있습니다. 쿠키를 차단하면 로그인이 되지 않을 수 있습니다.',
          '편지 임시 저장과 마지막으로 로그인한 소셜 서비스 종류를 이용자의 브라우저(localStorage)에만 저장하며 서버로 보내지 않습니다. 브라우저의 사이트 데이터 삭제로 지울 수 있습니다.',
        ],
      },
      {
        heading: '6. 이용자의 권리',
        items: [
          '이용자는 언제든지 자신의 정보를 확인하거나 삭제(탈퇴)할 수 있습니다. 서비스 화면에서 할 수 없는 요청은 아래 연락처로 보내 주시면 지체 없이 처리합니다.',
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
        heading: '8. 개인정보 보호 책임자와 연락처',
        items: ['{brand} 운영자', '이메일: {email}'],
      },
      {
        heading: '9. 처리방침의 변경',
        items: ['이 처리방침을 바꾸면 시행 7일 전부터 서비스 화면에 알립니다.'],
      },
    ],
  },
  login: {
    title: '로그인',
    description: '트리를 만들려면 로그인해 주세요.\n메시지를 보내는 친구는 로그인하지 않아도 돼요.',
    privacyNotice: '로그인 전에 개인정보 처리방침을 확인해 주세요.',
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
  me: {
    loggedInWith: {
      google: '구글로 로그인했어요',
      kakao: '카카오로 로그인했어요',
      naver: '네이버로 로그인했어요',
    },
    logout: '로그아웃',
    createTitle: '닉네임을 정해 주세요',
    createPlaceholder: '예: 지우',
    createHint: "트리는 '닉네임 의 트리'로 보여요. 닉네임은 나중에 바꿀 수 없어요.",
    createSubmit: '트리 만들기',
    creating: '만드는 중',
    nicknameRequired: '닉네임을 입력해 주세요.',
    inappropriateNickname: '사용할 수 없는 표현이 있어요. 다른 닉네임을 입력해 주세요.',
    share: '공유하기',
    shareTitle: (name: string) => `${name}에 메시지를 남겨 주세요`,
    copied: '링크를 복사했어요',
    copyFailed: '복사하지 못했어요. 아래 링크를 직접 복사해 주세요.',
    shareLink: '공유 링크',
    messageCount: (count: number) => `장식 ${count}개`,
    emptyTree: '아직 장식이 없어요. 링크를 공유해 보세요!',
    lockedMessage: '12월 25일에 열려요',
  },
  treeView: {
    leaveMessage: '메시지 남기기',
    full: '이 트리는 장식이 가득 찼어요',
    manageMyTree: '내 트리 관리',
    notFoundTitle: '트리를 찾을 수 없어요',
    notFoundDescription: '링크가 잘못되었거나 트리가 삭제되었어요.',
    createMine: '내 트리 만들기',
  },
  write: {
    title: '메시지 남기기',
    to: (treeName: string) => `${treeName}에 남기는 메시지`,
    nickname: '닉네임',
    nicknamePlaceholder: '트리 주인에게 보일 이름',
    content: '메시지',
    contentPlaceholder: '12월 25일에 열려요. 마음을 담아 적어 주세요.',
    pokemon: '포켓몬',
    choosePokemon: '포켓몬을 골라 주세요',
    ball: '장식 볼',
    send: '보내기',
    sending: '보내는 중',
    needPokemon: '포켓몬을 골라 주세요.',
    needNickname: '닉네임을 입력해 주세요.',
    needContent: '메시지를 입력해 주세요.',
    autosaved: '쓰던 내용은 이 기기에 자동 저장돼요.',
    inappropriate: '전하기 어려운 표현이 있어요. 고쳐서 다시 보내 주세요.',
    tooManyRequests: (seconds?: number) =>
      seconds ? `잠시 후 다시 보내 주세요 (${seconds}초)` : '잠시 후 다시 보내 주세요.',
    treeFull: '그사이 트리가 가득 찼어요. 쓰던 내용은 이 기기에 남아 있어요.',
    failed: '전송하지 못했어요. 다시 시도해 주세요.',
  },
  sent: {
    chosen: (pokemon: string) =>
      `${pokemon}${hasFinalConsonant(pokemon) ? '과' : '와'} 함께 보냈어요`,
    done: '메시지를 보냈어요',
    shiny: '반짝이는 이로치와 함께예요!',
    description: '12월 25일에 트리 주인이 열어 볼 수 있어요.',
    backToTree: '트리 보러 가기',
    createMine: '나도 트리 만들기',
    viewMine: '내 트리 보기',
  },
  picker: {
    pokemonTitle: '포켓몬 고르기',
    ballTitle: '장식 볼 고르기',
    ballDescription: '트리에 달릴 볼을 골라 주세요. 공개 전에도 모두에게 보여요.',
    searchLabel: '포켓몬 이름 검색',
    searchPlaceholder: '이름, 초성(ㅍㅋㅊ), 도감 번호',
    generation: '세대',
    generationChip: (generation: number) => `${generation}세대`,
    type: '타입',
    resetFilters: '필터 초기화',
    resultCount: (count: number) => `${count}마리`,
    starters: '세대별 스타팅 포켓몬',
    empty: '찾는 포켓몬이 없어요. 다른 이름이나 초성으로 찾아보세요.',
    selected: '선택됨',
    random: '랜덤',
    randomLabel: '전체 포켓몬 중 랜덤으로 고르기',
    confirmTitle: '이 아이를 맡길까?',
    yes: '예',
    no: '아니오',
    shinyBadge: '이로치',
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
  },
} as const

export type Strings = typeof strings
