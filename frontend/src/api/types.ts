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
}

export interface MeResponse {
  provider: LoginProvider
  /** 트리 주인 닉네임. 트리를 만들 때 정하므로 트리가 없으면 null (#58) */
  nickname: string | null
  tree: { treeId: string; ownerNickname: string; messageCount: number } | null
  /** 탈퇴 유예 중 로그인해 탈퇴 신청이 취소됐으면 로그인 뒤 처음 한 번만 true (TD-10, #105) */
  withdrawalCancelled: boolean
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
}

/** 트리 주인이 배치한 포켓몬 (POL-CMP). 공개 전에도 누구나 받는다 */
export interface Companion {
  slot: number
  shiny: boolean
  character: CharacterView
}

export interface PageInfo {
  number: number
  size: number
  totalPages: number
}

export interface TreeResponse {
  treeId: string
  ownerNickname: string
  isOwner: boolean
  revealed: boolean
  messageCount: number
  full: boolean
  decorations: Decoration[]
  /** 0~6개, slot 오름차순. 페이지와 상관없이 항상 전체 */
  companions: Companion[]
  page: PageInfo
}

export interface ErrorResponse {
  code: string
  message: string
  fields?: Record<string, string>
}

export interface CreateMessageRequest {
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

export interface PublicLetterDecoration {
  letterId: number
  nickname: string
  ball: BallView
  /** 로그인한 사람이 쓴 편지. 비로그인이면 항상 false */
  mine: boolean
  createdAt: string
}

/** 로그인했을 때만 온다. 쓰기 전에 한도를 알려 주기 위한 칸 */
export interface PublicLetterQuota {
  /** 6시간 구간(KST 0·6·12·18시 시작)마다 보낼 수 있는 수 (#174) */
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
