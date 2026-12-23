import { friendLetter, sampleSentLetters, pikachuReply } from './letter-samples'
import { appNow } from '@/lib/dev-clock'

import type { BallView, LoginProvider } from '../types'
import { DEMO_TREE_ID, mockBalls, type MockPublicLetter, type MockUniteLetter } from './fixtures'

/** 목 서버의 저장 상태. 새로고침해도 이어지도록 로컬스토리지에 둔다 */
export interface MockMessage {
  messageId: number
  nickname: string
  content: string
  characterId: number
  shiny: boolean
  ball: BallView
  /** 같은 번호로 다시 보내면 처음 편지를 돌려준다 (#81) */
  requestId?: string
  createdAt: string
}

export interface MockTree {
  treeId: string
  ownerNickname: string
  ownerProvider: LoginProvider | null
  hideMessageCount?: boolean
  messages: MockMessage[]
}

export interface MockState {
  provider: LoginProvider | null
  /** 로그아웃(또는 탈퇴)한 상태. 처음 접속한 개발자는 로그인한 것으로 보지만, 로그아웃한 뒤에는 `GET /me`가 401을 준다 */
  loggedOut?: boolean
  /** 탈퇴를 신청한 제공자. 다음 `GET /me`에서 탈퇴 취소를 한 번 알린다 */
  withdrawnProvider?: LoginProvider | null
  /** 목에서 쓴 공용 편지를 포함한 전체. 없으면 고정 데이터(`mockPublicLetters`)로 시작한다 */
  publicLetters?: MockPublicLetter[]
  pokemonLettersPrivate?: Partial<Record<LoginProvider, boolean>>
  pendingReplies?: number[]
  replyTexts?: Record<number, string>
  /** 트리 주인이 연 답장의 도감 번호와 처음 연 시각 */
  openedReplies?: Record<number, string>
  /** 목에서 쓴 유나이트 편지를 포함한 전체. 없으면 고정 데이터로 시작한다 */
  uniteLetters?: MockUniteLetter[]
  trees: Record<string, MockTree>
  nextMessageId: number
}

// 저장 형식이 바뀌면 이름을 바꿔 예전 목 데이터를 버린다
const STORAGE_KEY = 'pokeletter:mock-db-v3'

function demoTree(): MockTree {
  return {
    treeId: DEMO_TREE_ID,
    ownerNickname: '지우',
    ownerProvider: null,
    messages: [],
  }
}

function initialState(): MockState {
  return {
    provider: null,
    trees: { [DEMO_TREE_ID]: demoTree() },
    nextMessageId: 1,
  }
}

// 개발용 내 트리 미리보기는 탭에서만 유지하고 기존 목 데이터는 읽거나 덮어쓰지 않는다.
const preview = import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview')
const previewTree = preview === 'pull' || preview === 'letters'
let memoryState: MockState | null = null

export function loadMockState(): MockState {
  if (memoryState) return memoryState
  if (previewTree) {
    memoryState = initialState()
    memoryState.provider = 'kakao'
    memoryState.trees[DEMO_TREE_ID].ownerProvider = 'kakao'
    memoryState.openedReplies = Object.fromEntries(
      [1, 4, 6, 7, 25, 37, 94, 133].map((dexNo) => [dexNo, '2026-12-25T00:00:00+09:00']),
    )
    if (preview === 'letters') {
      const tree = memoryState.trees[DEMO_TREE_ID]
      memoryState.replyTexts = { 25: pikachuReply }
      tree.messages = [
        {
          messageId: 1,
          nickname: '이슬',
          characterId: 1,
          shiny: true,
          ball: mockBalls[0],
          content: '지우야, 메리 크리스마스!\n올해도 함께해 줘서 고마워.',
          createdAt: '2026-12-20T12:00:00+09:00',
        },
      ]
      tree.messages.push({
        ...tree.messages[0],
        nickname: '웅이',
        messageId: 2,
        content: friendLetter,
        shiny: false,
      })
      memoryState.nextMessageId = 3
      memoryState.publicLetters = sampleSentLetters(tree.ownerNickname, 'kakao')
    }
    return memoryState
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    memoryState = saved ? (JSON.parse(saved) as MockState) : initialState()
  } catch {
    memoryState = initialState()
  }
  return memoryState
}

export function saveMockState(state: MockState) {
  memoryState = state
  if (previewTree) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 저장소를 쓸 수 없는 환경이면 메모리에만 둔다
  }
}

/** 테스트와 개발 도구에서 목 상태를 처음으로 되돌린다 */
export function resetMockState() {
  memoryState = null
  if (previewTree) return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 무시
  }
}

export function findOwnedTree(state: MockState): MockTree | undefined {
  if (!state.provider) return undefined
  return Object.values(state.trees).find((tree) => tree.ownerProvider === state.provider)
}

/**
 * 목 모드에서 공개 후 화면을 미리 보려면 개발자 도구 콘솔에서
 * `localStorage.setItem('pokeletter:mock-revealed', 'true')` 후 새로고침한다.
 */
export function isMockRevealed(revealAt: string): boolean {
  if (previewTree) return true
  try {
    if (localStorage.getItem('pokeletter:mock-revealed') === 'true') return true
  } catch {
    // 무시
  }
  return appNow().getTime() >= Date.parse(revealAt)
}
