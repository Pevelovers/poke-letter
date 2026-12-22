import type { Companion } from '@/api/types'
import { assets } from '@/config/assets'

import { landingShiny, pickCompanions, rerollCompanions } from './companions'

const companion = (dexNo: number): Companion => ({
  dexNo,
  pokemon: {
    dexNo,
    name: `포켓몬${dexNo}`,
    imageUrl: `https://img/pokemon/${dexNo}.png`,
    shinyImageUrl: `https://img/pokemon/shiny/${dexNo}.png`,
  },
})

/** `crypto.getRandomValues`가 차례로 돌려줄 0~1 값. 다 쓰면 마지막 값을 되풀이한다 */
function mockRandom(...values: number[]) {
  let index = 0
  return vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    const value = values[Math.min(index++, values.length - 1)]
    ;(array as Uint32Array)[0] = Math.floor(value * 2 ** 32)
    return array
  })
}

describe('pickCompanions', () => {
  afterEach(() => vi.restoreAllMocks())

  it('랜딩 두 자리는 같은 종이어도 20%로 따로 뽑고 다시 렌더링해도 유지한다', () => {
    mockRandom(0.5, 0.199, 0.5, 0.201)
    expect(landingShiny('delibird', 225)).toBe(true)
    expect(landingShiny('popular', 225)).toBe(false)
    expect(landingShiny('delibird', 225)).toBe(true)
  })

  it('6마리 이하면 모두 서버 순서대로 보여 준다', () => {
    mockRandom(0.5)
    const picked = pickCompanions('tree-a', [1, 2, 3].map(companion), 'pokemon')
    expect(picked.map((walker) => walker.key)).toEqual([1, 2, 3])
    expect(picked[0]).toEqual({ key: 1, imageUrl: 'https://img/pokemon/1.png', name: '포켓몬1' })
  })

  it('6마리를 넘으면 무작위 6마리를 서버 순서대로 보여 준다', () => {
    // 포켓몬마다 [순위, 이로치] 순서로 뽑는다. 3번과 5번의 순위가 가장 커서 빠진다
    const ranks = [0.1, 0.2, 0.9, 0.3, 0.8, 0.4, 0.5, 0.6]
    mockRandom(...ranks.flatMap((rank) => [rank, 0.5]))
    const picked = pickCompanions('tree-b', [1, 2, 3, 4, 5, 6, 7, 8].map(companion), 'pokemon')
    expect(picked.map((walker) => walker.key)).toEqual([1, 2, 4, 6, 7, 8])
  })

  it('한 마리당 20% 확률로 이로치 이미지를 쓰고, 실패하면 일반 이미지로 돌아간다', () => {
    // 1번은 0.199(이로치), 2번은 0.201(아님)
    mockRandom(0.5, 0.199, 0.5, 0.201)
    const [first, second] = pickCompanions('tree-c', [1, 2].map(companion), 'pokemon')
    expect(first).toEqual({
      key: 1,
      imageUrl: 'https://img/pokemon/shiny/1.png',
      fallbackImageUrl: 'https://img/pokemon/1.png',
      shiny: true,
      name: '포켓몬1',
    })
    expect(second.imageUrl).toBe('https://img/pokemon/2.png')
  })

  it('같은 페이지에서 다시 불러도 다시 뽑지 않는다 (새로고침할 때만 다시 뽑는다)', () => {
    const random = mockRandom(0.5, 0.01)
    const first = pickCompanions('tree-d', [companion(1)], 'pokemon')
    const again = pickCompanions('tree-d', [companion(1)], 'pokemon')
    expect(again).toEqual(first)
    expect(random).toHaveBeenCalledTimes(2)
  })

  it('당길 때 내 트리의 추첨 결과만 교체하고 이후에도 유지한다', () => {
    mockRandom(0.5, 0.5, 0.5, 0.5, 0.5, 0.1)
    const list = [companion(7)]
    const other = pickCompanions('other', list, 'pokemon')
    expect(pickCompanions('mine', list, 'pokemon')[0].shiny).toBeFalsy()
    const next = rerollCompanions('mine', list)
    expect(next[0].shiny).toBe(true)
    expect(pickCompanions('mine', list, 'pokemon')[0].shiny).toBe(true)
    expect(pickCompanions('other', list, 'pokemon')).toEqual(other)
  })

  it('대체 팩이면 포켓몬 대신 기본 오너먼트가 걷는다', () => {
    mockRandom(0.5, 0.01)
    const picked = pickCompanions('tree-e', [1, 2].map(companion), 'ornament')
    expect(picked.map((walker) => walker.imageUrl)).toEqual([
      assets.defaultOrnament,
      assets.defaultOrnament,
    ])
    expect(picked.some((walker) => walker.name.includes('포켓몬'))).toBe(false)
  })

  it('설정을 아직 못 받았거나 연 답장이 없으면 아무도 걷지 않는다', () => {
    expect(pickCompanions('tree-f', [companion(1)], undefined)).toEqual([])
    expect(pickCompanions('tree-f', [], 'pokemon')).toEqual([])
    expect(pickCompanions('tree-f', undefined, 'pokemon')).toEqual([])
  })
})
