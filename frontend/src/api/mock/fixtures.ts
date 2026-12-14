import type { BallView, UniteCharacter } from '../types'
import { mockCharacters } from './characters'

/**
 * 목 API용 데이터. 이미지는 외부 스프라이트 URL을 그대로 쓴다 (POL-IP-03).
 *
 * 장식 볼 38종 (design.md §3 분류 순서: 일반 8, 특수 12, 구 볼 7, 히스이 11).
 * ballId와 스프라이트는 PokéAPI 아이템 값이다 (2026-11-20 확인). 실제 서비스에서는 시드가 넣는다.
 */
const ITEM_SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'

const ballRows: Array<[name: string, itemKey: string, ballId: number]> = [
  ['몬스터볼', 'poke-ball', 4],
  ['슈퍼볼', 'great-ball', 3],
  ['하이퍼볼', 'ultra-ball', 2],
  ['마스터볼', 'master-ball', 1],
  ['사파리볼', 'safari-ball', 5],
  ['파크볼', 'park-ball', 456],
  ['컴퍼티션볼', 'sport-ball', 457],
  ['울트라볼', 'beast-ball', 887],
  ['네트볼', 'net-ball', 6],
  ['다이브볼', 'dive-ball', 7],
  ['네스트볼', 'nest-ball', 8],
  ['리피트볼', 'repeat-ball', 9],
  ['타이머볼', 'timer-ball', 10],
  ['럭셔리볼', 'luxury-ball', 11],
  ['프리미어볼', 'premier-ball', 12],
  ['다크볼', 'dusk-ball', 13],
  ['힐볼', 'heal-ball', 14],
  ['퀵볼', 'quick-ball', 15],
  ['프레셔스볼', 'cherish-ball', 16],
  ['드림볼', 'dream-ball', 617],
  ['루어볼', 'lure-ball', 449],
  ['레벨볼', 'level-ball', 450],
  ['문볼', 'moon-ball', 451],
  ['헤비볼', 'heavy-ball', 452],
  ['스피드볼', 'fast-ball', 453],
  ['프렌드볼', 'friend-ball', 454],
  ['러브러브볼', 'love-ball', 455],
  ['스트레인지볼', 'strange-ball', 1663],
  ['몬스터볼(히스이)', 'lapoke-ball', 2220],
  ['슈퍼볼(히스이)', 'lagreat-ball', 2221],
  ['하이퍼볼(히스이)', 'laultra-ball', 2222],
  ['헤비볼(히스이)', 'laheavy-ball', 2223],
  ['메가톤볼', 'laleaden-ball', 2224],
  ['기가톤볼', 'lagigaton-ball', 2225],
  ['페더볼', 'lafeather-ball', 2226],
  ['윙볼', 'lawing-ball', 2227],
  ['제트볼', 'lajet-ball', 2228],
  ['오리진볼', 'laorigin-ball', 2229],
]

export const mockBalls: BallView[] = ballRows.map(([name, itemKey, ballId]) => ({
  ballId,
  name,
  imageUrl: `${ITEM_SPRITE}/${itemKey}.png`,
}))

export const mockNicknames = [
  '이슬',
  '웅이',
  '피카츄친구',
  '눈사람',
  '산타',
  '루돌프',
  '초코',
  '별빛',
  '하늘',
  '겨울잠',
  '호빵',
  '귤',
  '썰매',
]

/** 목 모드에서 공유 링크로 바로 볼 수 있는 예시 트리 */
export const DEMO_TREE_ID = 'demoTree01'

export interface MockPublicLetter {
  letterId: number
  dexNo: number
  nickname: string
  content: string
  ball: BallView
  /** 목에서 로그인했을 때 "내 편지"로 보일 편지 */
  mine: boolean
  /** 목에서 쓴 편지의 중복 저장 방지 번호 */
  requestId?: string
  createdAt: string
}

/**
 * 목 모드의 포켓몬 공용 트리 편지 (명세 6장). 피카츄(25)는 두 쪽, 파이리(4)는 한 쪽,
 * 이브이(133)는 한 통. 그 밖의 포켓몬은 트리가 없다
 */
export const mockPublicLetters: MockPublicLetter[] = [
  ...[...Array(14).keys()].map((index) => publicLetter(25, index)),
  ...[...Array(6).keys()].map((index) => publicLetter(4, index)),
  publicLetter(133, 0),
].map((letter, index) => ({ ...letter, letterId: 9001 + index }))

function publicLetter(dexNo: number, index: number): MockPublicLetter {
  return {
    letterId: 0,
    dexNo,
    nickname: mockNicknames[(index + dexNo) % mockNicknames.length],
    content: '메리 크리스마스! 올해도 고마웠어.',
    ball: mockBalls[(index + dexNo) % mockBalls.length],
    mine: dexNo === 25 && index === 10,
    createdAt: new Date(Date.parse('2026-12-15T09:00:00+09:00') + index * 3_600_000).toISOString(),
  }
}

/**
 * 목 모드의 유나이트 포켓몬. 서버 이미지(`/unite/...`)는 저장소에 없으므로 일반 스프라이트로 대신한다.
 * 이미지가 안 뜨면 기본 오너먼트를 보여 주는 동작은 `public/unite/`가 없는 로컬 개발에서도 확인할 수 있다 (POL-IP-03)
 */
export const mockUniteCharacters: UniteCharacter[] = mockCharacters
  .filter((character) => character.form === 'base')
  .slice(0, 24)
  .map((character, index) => ({
    uniteCharacterId: 35900 + index,
    dexNo: character.dexNo,
    name: character.name,
    slug: `mock-${character.dexNo}`,
    imageUrl: character.imageUrl,
    stampImageUrl: character.imageUrl,
  }))

export interface MockUniteLetter {
  letterId: number
  nickname: string
  content: string
  uniteCharacterId: number
  requestId?: string
  createdAt: string
}

/** 두 쪽 반(45통)이라 쪽 넘김을 확인할 수 있다 */
export const mockUniteLetters: MockUniteLetter[] = [...Array(45).keys()].map((index) => ({
  letterId: 501 + index,
  nickname: mockNicknames[index % mockNicknames.length],
  content: '3년 동안 고마웠어. 다들 건강하게 지내!',
  uniteCharacterId: mockUniteCharacters[index % mockUniteCharacters.length].uniteCharacterId,
  createdAt: new Date(Date.parse('2026-12-15T09:00:00+09:00') + index * 1_800_000).toISOString(),
}))
