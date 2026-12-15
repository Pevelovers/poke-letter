import type { PokemonTreesResponse, TreeResponse, UniteTreeResponse } from '../types'
import { resetMockState } from './db'
import { DEMO_TREE_ID } from './fixtures'
import { handleMockRequest } from './handlers'

describe('가짜 편지가 없는 목 API (#209)', () => {
  // 테스트 준비 코드는 편지를 채워 주므로, 앱의 목(pnpm dev) 그대로의 빈 상태로 되돌린다
  beforeEach(() => resetMockState())

  it('랜딩에는 인기 트리가 없다 (빈 랜딩 안내)', async () => {
    expect(await handleMockRequest('GET', '/landing', undefined)).toEqual({ popular: null })
  })

  it('포켓몬 트리 목록이 비어 있다', async () => {
    const { trees } = await handleMockRequest<PokemonTreesResponse>(
      'GET',
      '/pokemon-trees',
      undefined,
    )
    expect(trees).toEqual([])
  })

  it('유나이트 작별 트리에 편지가 없다', async () => {
    const tree = await handleMockRequest<UniteTreeResponse>('GET', '/unite-tree?page=0', undefined)
    expect(tree.letterCount).toBe(0)
    expect(tree.decorations).toEqual([])
  })

  it('데모 개인 트리는 있지만 친구 편지가 없다', async () => {
    const tree = await handleMockRequest<TreeResponse>(
      'GET',
      `/trees/${DEMO_TREE_ID}?page=0`,
      undefined,
    )
    expect(tree.ownerNickname).toBe('지우')
    expect(tree.messageCount).toBe(0)
    expect(tree.decorations).toEqual([])
  })
})
