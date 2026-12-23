/**
 * API 요청·응답 타입 (docs/api/api-spec.md 기준).
 * 백엔드 springdoc이 준비되면 `pnpm api:generate`로 만든 타입으로 바꾼다.
 */

export type LoginProvider = 'google' | 'kakao' | 'naver'

export interface AppConfigResponse {
  revealAt: string
  serverTime: string
  loginProviders: LoginProvider[]
  characterPack: 'pokemon' | 'ornament'
  notice: string | null
  /** 유나이트 작별 트리 접수 마감 시각 (2027-03-23 09:00 KST) */
  uniteCloseAt: string
}

export interface MeResponse {
  provider: LoginProvider
  /** 트리 주인 닉네임. 트리를 만들 때 정하므로 트리가 없으면 null (#58) */
  nickname: string | null
  tree: { treeId: string; ownerNickname: string; messageCount: number } | null
  /** 탈퇴 유예 중 로그인해 탈퇴 신청이 취소됐으면 로그인 뒤 처음 한 번만 true (TD-10, #105) */
  withdrawalCancelled: boolean
  pokemonLettersPrivate?: boolean
  pokemonLettersAsked?: boolean
}

export interface CreateTreeRequest {
  /** 트리 주인 닉네임. 앞뒤 공백을 지운 뒤 1~10자, 바꿀 수 없다 (POL-TRE-02) */
  nickname: string
}

export interface CreateTreeResponse {
  treeId: string
  ownerNickname: string
  shareUrl: string
}

export interface BallView {
  ballId: number
  name: string
  imageUrl: string
}

/** 메시지에 담긴 포켓몬. 이로치면 imageUrl이 이로치 이미지다 */
export interface CharacterView {
  characterId: number
  name: string
  imageUrl: string
}

export interface Decoration {
  messageId: number
  nickname: string
  ball: BallView
  /** 이로치 당첨. 공개 전에도 온다 (POL-CHR-12) */
  shiny: boolean
  /** 공개 전에는 null, 공개 후에는 누구나 받는다 (POL-RVL-01, 03) */
  character: CharacterView | null
  createdAt: string
  /** 포켓몬 공용 트리에서 내가 쓴 편지 (명세 6장 `mine`). 개인 트리에는 없다 */
  mine?: boolean
  /** 아직 열지 않은 포켓몬 답장 장식 (명세 6장 `replies`의 `opened: false`) */
  unreadReply?: boolean
}

/**
 * 트리 옆 포켓몬: 트리 주인이 연 답장의 포켓몬 (명세 6장, POL-CMP-08). 트리 옆을 걷는다 (#116, `pickCompanions`)
 */
export interface Companion {
  dexNo: number
  pokemon: PokemonView
}

/** 내 트리에 달리는 포켓몬 답장 장식. 문구는 없고 열기 API로 받는다 (명세 6장) */
export interface ReplyDecoration {
  dexNo: number
  pokemon: PokemonView
  /** 항상 몬스터볼 */
  ball: BallView
  opened: boolean
  /** 지금 열 수 있는 답장인지 여부 (#380). 이전 서버에서는 생략된다. */
  ready?: boolean
  repliedAt: string
}

/** `POST /trees/{treeId}/replies/{dexNo}/open` 응답. 다시 열어도 같다 */
export interface ReplyView {
  dexNo: number
  pokemon: PokemonView
  text: string
  repliedAt: string
  openedAt: string
}

export interface PageInfo {
  number: number
  size: number
  totalPages: number
}

interface TreeBase {
  treeId: string
  ownerNickname: string
  isOwner: boolean
  revealed: boolean
  /** 1/31 이후 읽기 전용이면 false. 버튼은 그대로 두고 누르면 마감 안내를 보여 준다 (F-OPS-10) */
  acceptingLetters: boolean
  full: boolean
  hideMessageCount: boolean
  /** 트리 주인이 연 답장의 포켓몬, openedAt 오름차순 */
  companions: Companion[]
}

export type TreeResponse = TreeBase &
  (
    | {
        isOwner: false
        hideMessageCount: true
        decorations: Pick<Decoration, 'ball'>[]
        messageCount?: never
        replies?: never
        page?: never
      }
    | {
        messageCount: number
        decorations: Decoration[]
        /** 트리 주인에게만 온다. 페이지 없이 전부, repliedAt 오름차순. 공개 전에는 빈 배열 (POL-PUB-08) */
        replies?: ReplyDecoration[]
        page: PageInfo
      }
  )

export interface ErrorResponse {
  code: string
  message: string
  fields?: Record<string, string>
}

export interface CreateMessageRequest {
  /** 중복 저장 방지 번호(UUID). 서버는 필수로 받고 없으면 400이다 (#81) */
  requestId: string
  nickname: string
  content: string
  characterId: number
  shiny: boolean
  ballId: number
  allowMasking: boolean
}

export interface CreateMessageResponse {
  messageId: number
  nickname: string
  ball: BallView
  shiny: boolean
  character: CharacterView
}

export type PokemonType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy'

export interface Character {
  characterId: number
  dexNo: number
  form: string
  /** 리전폼도 원래 이름 그대로다 (POL-CHR-06) */
  name: string
  /** 대체 팩이면 null */
  generation: number | null
  types: PokemonType[] | null
  imageUrl: string
  /** 이로치 스프라이트. 없는 폼은 imageUrl과 같다 (POL-CHR-12) */
  shinyImageUrl: string
}

export interface CharactersResponse {
  pack: 'pokemon' | 'ornament'
  characters: Character[]
}

export interface BallsResponse {
  pack: 'pokemon' | 'ornament'
  balls: BallView[]
}

/** 포켓몬 공용 트리를 대표하는 포켓몬. 그 종의 기본 폼이다 (명세 6장) */
export interface PokemonView {
  dexNo: number
  name: string
  imageUrl: string
  shinyImageUrl: string
}

export interface PokemonTreesResponse {
  /** 편지가 있는 포켓몬만, 편지 수가 많은 순 */
  trees: Array<{ dexNo: number; letterCount: number }>
}

/** 포켓몬 트리 찾기의 인기 포켓몬 (명세 6장 GET /pokemon-trees/popular, POL-PUB-13, #271) */
export interface PopularTreesResponse {
  /** RECENT: 방금 끝난 3시간 구간 기준, ALL_TIME: 그 구간에 편지가 없어 누적 기준 */
  basis: 'RECENT' | 'ALL_TIME'
  from: string | null
  to: string | null
  /** 순위 순, 많아야 5개. 같은 편지 수는 같은 순위(1·1·2·3위). letterCount는 누적 편지 수 */
  trees: Array<{ rank: number; dexNo: number; letterCount: number }>
}

export interface PublicLetterDecoration {
  letterId: number
  nickname: string
  ball: BallView
  /** 로그인한 사람이 쓴 편지. 비로그인이면 항상 false */
  mine: boolean
  locked?: boolean
  createdAt: string
}

/** 로그인했을 때만 온다. 쓰기 전에 한도를 알려 주기 위한 칸 */
export interface PublicLetterQuota {
  /** 3시간 구간(KST 0·3·6·9·12·15·18·21시 시작)마다 보낼 수 있는 수 (#272) */
  limit: number
  /** 이번 구간에 보낸 수. 숨긴 편지도 센다 */
  sentInWindow: number
  sentToThisPokemonInWindow: boolean
  /** 이번 구간이 끝나 한도가 다시 채워지는 시각 */
  windowEndsAt: string
  replyReserved: boolean
  nicknameRequired: boolean
}

export interface PokemonTreeResponse {
  pokemon: PokemonView
  revealed: boolean
  /** 1/31 이후 읽기 전용이면 false */
  acceptingLetters: boolean
  letterCount: number
  decorations: PublicLetterDecoration[]
  me?: PublicLetterQuota
  page: PageInfo
}

export interface PublicLetterResponse extends PublicLetterDecoration {
  content: string
}

/** `GET /me/public-letters`의 편지 하나 (#406). 보낸 사람은 나라서 닉네임이 없다 */
export interface MyPublicLetter {
  letterId: number
  /** 받는 포켓몬 (기본 폼) */
  pokemon: PokemonView
  content: string
  ball: BallView
  createdAt: string
}

/** `GET /me/public-letters` 응답. 내가 보낸 포켓몬 편지, 최근 것부터 10통씩 (#406) */
export interface MyPublicLettersResponse {
  letters: MyPublicLetter[]
  page: PageInfo
}

export interface WritePublicLetterRequest {
  /** 중복 저장 방지 번호 (UUID, POL-PUB-11) */
  requestId: string
  content: string
  ballId: number
  allowMasking: boolean
}

export interface WritePublicLetterResponse {
  letter: PublicLetterDecoration
  me: PublicLetterQuota
}

/** 유나이트 포켓몬. 이미지 주소는 서버가 slug로 만든다 (명세 7장, TD-22) */
export interface UniteCharacter {
  uniteCharacterId: number
  dexNo: number
  name: string
  slug: string
  /** 전신: 선택 화면, 열린 편지 */
  imageUrl: string
  /** 얼굴 확대: 트리의 우표 */
  stampImageUrl: string
}

export interface UniteCharactersResponse {
  characters: UniteCharacter[]
}

/** 유나이트 트리의 장식(우표) 하나. 볼도, 내 편지 표시도 없다 */
export interface UniteDecoration {
  letterId: number
  nickname: string
  uniteCharacter: UniteCharacter
  createdAt: string
}

export interface UniteTreeResponse {
  revealed: boolean
  /** 마감 전이면 true. false면 "편지 남기기"를 숨긴다 */
  acceptingLetters: boolean
  closeAt: string
  letterCount: number
  decorations: UniteDecoration[]
  page: PageInfo
}

export interface UniteLetterResponse extends UniteDecoration {
  content: string
}

export interface WriteUniteLetterRequest {
  /** 중복 저장 방지 번호 (UUID) */
  requestId: string
  nickname: string
  content: string
  uniteCharacterId: number
  allowMasking: boolean
}

/** 트리 주인이 공개 후 여는 친구 메시지 하나 (명세 3장). 포켓몬은 이로치면 이로치 이미지다 */
export interface OwnerMessageResponse {
  messageId: number
  nickname: string
  content: string
  shiny: boolean
  character: CharacterView
  ball: BallView
  createdAt: string
}

/** 랜딩 인기 트리 (명세 6장 GET /landing, POL-LND-01·02) */
export interface LandingPopular {
  pokemon: PokemonView
  /** RECENT면 그 3시간 구간의 편지 수, ALL_TIME이면 누적 편지 수 */
  letterCount: number
  basis: 'RECENT' | 'ALL_TIME'
  from: string | null
  to: string | null
}

export interface LandingResponse {
  /** 포켓몬 트리가 하나도 없으면 null */
  popular: LandingPopular | null
}
