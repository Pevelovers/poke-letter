import { mockCharacters } from './characters'
import { findOwnedTree, loadMockState, saveMockState } from './db'
import { friendLetter, pikachuReply, sampleSentLetters } from './letter-samples'
import {
  DEMO_TREE_ID,
  mockBalls,
  mockNicknames,
  mockUniteCharacters,
  type MockPublicLetter,
  type MockUniteLetter,
} from './fixtures'

/**
 * 샘플 목 편지. 앱의 목 API(`pnpm dev`)는 기본으로 편지가 없고 (#209), 두 곳에서만 이 데이터를 채운다.
 * - 테스트: 시작할 때마다 채워 넣는다 (`test/setup.ts`)
 * - 개발 화면: 임시 시계 막대의 "샘플 편지" 버튼 (#240)
 * 시각은 12/15 09시부터 한 시간(유나이트는 30분) 간격의 고정 시각이다
 */

const FIRST_LETTER_AT = Date.parse('2026-12-15T09:00:00+09:00')

/** 피카츄(25) 트리의 편지 수. 딱 10통이라 한 쪽에 모두 보이고, 랜딩도 10개를 꽉 채워 단다 (#260) */
const PIKACHU_LETTER_COUNT = 10
/**
 * 피카츄 트리 편지의 닉네임과 볼. 가장 최근 편지부터 이 순서대로 보인다 (#260).
 * 볼 이름은 `mockBalls`의 이름이다 (프리미어볼)
 */
const PIKACHU_NICKNAMES = [
  '지우',
  '웅이',
  '이슬',
  '빛나',
  '용식',
  '단델',
  '난천',
  '진철',
  '금랑',
  '보미',
]
const PIKACHU_BALL_NAMES = [
  '다이브볼',
  '울트라볼',
  '러브러브볼',
  '스트레인지볼',
  '프리미어볼',
  '오리진볼',
  '몬스터볼',
  '프렌드볼',
  '마스터볼',
  '프레셔스볼',
]

function publicLetter(dexNo: number, index: number): MockPublicLetter {
  // 피카츄는 최근 편지부터 목록 순서대로 닉네임·볼을 정한다
  const pikachuRank = PIKACHU_LETTER_COUNT - 1 - index
  const pikachu = dexNo === 25
  const pikachuBall = mockBalls.find(
    (ball) => ball.name === PIKACHU_BALL_NAMES[pikachuRank % PIKACHU_BALL_NAMES.length],
  )
  return {
    letterId: 0,
    dexNo,
    nickname: pikachu
      ? PIKACHU_NICKNAMES[pikachuRank % PIKACHU_NICKNAMES.length]
      : mockNicknames[(index + dexNo) % mockNicknames.length],
    content: '메리 크리스마스! 올해도 고마웠어.',
    ball: (pikachu && pikachuBall) || mockBalls[(index + dexNo) % mockBalls.length],
    // 피카츄 트리의 내 편지: 최근 순서 4번째(빛나)
    mine: dexNo === 25 && index === PIKACHU_LETTER_COUNT - 1 - 3,
    createdAt: new Date(FIRST_LETTER_AT + index * 3_600_000).toISOString(),
  }
}

/** 포켓몬 공용 트리 편지: 피카츄(25) 10통(한 쪽), 파이리(4) 6통(한 쪽), 이브이(133) 1통 */
export const testPublicLetters: MockPublicLetter[] = [
  ...[...Array(PIKACHU_LETTER_COUNT).keys()].map((index) => publicLetter(25, index)),
  ...[...Array(6).keys()].map((index) => publicLetter(4, index)),
  publicLetter(133, 0),
].map((letter, index) => ({ ...letter, letterId: 9001 + index }))

/** 유나이트 작별 편지: 두 쪽 반(45통)이라 쪽 넘김을 확인할 수 있다 */
export const testUniteLetters: MockUniteLetter[] = [...Array(45).keys()].map((index) => ({
  letterId: 501 + index,
  nickname: mockNicknames[index % mockNicknames.length],
  content: '3년 동안 고마웠어. 다들 건강하게 지내!',
  uniteCharacterId: mockUniteCharacters[index % mockUniteCharacters.length].uniteCharacterId,
  createdAt: new Date(FIRST_LETTER_AT + index * 1_800_000).toISOString(),
}))

/** 데모 개인 트리(`demoTree01`)의 친구 편지: 닉네임 수만큼 */
function demoTreeMessages() {
  const start = Date.parse('2026-12-01T09:00:00+09:00')
  return mockNicknames.map((nickname, index) => ({
    messageId: index + 1,
    nickname,
    content: '메리 크리스마스!',
    characterId: mockCharacters[(index * 7) % mockCharacters.length].characterId,
    // 반짝임을 확인할 수 있게 두 개는 이로치로 둔다
    shiny: index === 2 || index === 7,
    ball: mockBalls[index % mockBalls.length],
    createdAt: new Date(start + index * 3_600_000).toISOString(),
  }))
}

/** 개발 화면의 "샘플 편지" 버튼이 편지 날짜를 앞당기는 만큼(7일). 아래 `seedMockLetters`를 본다 */
export const DEV_SAMPLE_DAYS_AGO = 7

const earlier = <T extends { createdAt: string }>(items: T[], shiftMs: number): T[] =>
  shiftMs === 0
    ? items
    : items.map((item) => ({
        ...item,
        createdAt: new Date(Date.parse(item.createdAt) - shiftMs).toISOString(),
      }))

/**
 * 목 상태에 공용·유나이트·데모 트리 편지를 채운다. `resetMockState()` 다음에 부른다.
 * `daysAgo`만큼 편지 날짜를 앞당길 수 있다. 개발 화면은 7일 앞당겨, 샘플 날짜가 "방금 끝난 3시간 구간"에
 * 걸려 랜딩이 그 구간의 편지만 다는 일(예: 10통 중 1개)을 막는다. 앞당기면 구간에 편지가 없어
 * 랜딩은 누적 1등(피카츄 10통)을 10개 꽉 차게 단다 (#260)
 */
export function seedMockLetters(daysAgo = 0, includePersonal = false) {
  const state = loadMockState()
  const demo = state.trees[DEMO_TREE_ID]
  const shiftMs = daysAgo * 86_400_000
  const owner = findOwnedTree(state)
  const sampleAuthor = includePersonal && owner && state.provider
  const trees: typeof state.trees = {
    ...state.trees,
    [DEMO_TREE_ID]: { ...demo, messages: earlier(demoTreeMessages(), shiftMs) },
  }
  let publicLetters = earlier(testPublicLetters, shiftMs)
  let nextMessageId = Math.max(state.nextMessageId, mockNicknames.length + 1)
  if (sampleAuthor) {
    // 미리보기와 시계 도구에서 같은 긴 편지를 사용한다. 기존 개인 트리의 편지는 보존한다.
    const messages = owner.messages.filter((message) => message.content !== friendLetter)
    trees[owner.treeId] = {
      ...owner,
      messages: [
        ...messages,
        {
          messageId: nextMessageId++,
          nickname: '웅이',
          characterId: 1,
          shiny: false,
          content: friendLetter,
          ball: mockBalls[0],
          createdAt: '2026-12-20T12:00:00+09:00',
        },
      ],
    }
    publicLetters = [
      ...publicLetters.filter((letter) => !letter.mine),
      ...earlier(sampleSentLetters(owner.ownerNickname, sampleAuthor), shiftMs),
    ]
  }
  saveMockState({
    ...state,
    trees,
    nextMessageId,
    publicLetters,
    replyTexts: sampleAuthor ? { ...state.replyTexts, 25: pikachuReply } : state.replyTexts,
    uniteLetters: earlier(testUniteLetters, shiftMs),
  })
}
