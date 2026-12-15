import {
  LANDING_TREE_ANCHOR,
  LANDING_TREE_BASE_FROM_BOTTOM,
  LANDING_TREE_SCALE,
  SCENE_PADDING_BOTTOM,
  TREE_BASE_LIFT,
  treeZoomFor,
} from '@/lib/tree-geometry'

describe('treeZoomFor (#234)', () => {
  // 390px 폭 장면은 높이 418px이다
  const W = 390
  const H = 418

  it('트리는 장면 높이에 들어오도록 줄이고, 배경은 랜딩 트리와의 크기 비율만큼 확대한다', () => {
    const { treeScale, zoom } = treeZoomFor(W, H)

    // 트리 장면 높이(440 × 배율)가 장면에서 아래 여백을 뺀 높이를 넘지 않는다
    expect(440 * treeScale).toBeLessThanOrEqual(H - SCENE_PADDING_BOTTOM + 0.001)
    expect(treeScale).toBeCloseTo((H - SCENE_PADDING_BOTTOM) / 440, 5)
    // 확대 배율 = 이 화면 트리 배율 / 랜딩 트리 배율(0.5)
    expect(zoom).toBeCloseTo(treeScale / LANDING_TREE_SCALE, 5)
    expect(zoom).toBeGreaterThan(1)
  })

  it('확대 기준점은 랜딩 트리 밑동이고, 확대 뒤 이 화면 트리 밑동으로 옮긴다', () => {
    const { origin, translate } = treeZoomFor(W, H)

    expect(origin).toEqual({
      x: LANDING_TREE_ANCHOR * W,
      y: H - LANDING_TREE_BASE_FROM_BOTTOM,
    })
    // 기준점 + 이동 = 이 화면 트리 밑동 (가로 가운데, 바닥에서 여백 + 띄움만큼 위). 390px 폭은 그대로 맞는다
    expect(origin.x + translate.x).toBeCloseTo(W / 2, 5)
    expect(origin.y + translate.y).toBeCloseTo(H - SCENE_PADDING_BOTTOM - TREE_BASE_LIFT, 5)
  })

  it('확대한 그림이 장면 상자 네 변을 모두 덮는다 (빈 곳이 보이지 않는다)', () => {
    for (const [w, h] of [
      [390, 418],
      [360, 385],
      [320, 352],
    ] as const) {
      const { zoom, origin, translate } = treeZoomFor(w, h)
      // 상자 모서리가 확대·이동 뒤 어디로 가는지: p' = origin + (p - origin) × zoom + translate
      const at = (p: number, o: number, t: number) => o + (p - o) * zoom + t
      expect(at(0, origin.x, translate.x)).toBeLessThanOrEqual(0)
      expect(at(w, origin.x, translate.x)).toBeGreaterThanOrEqual(w)
      expect(at(0, origin.y, translate.y)).toBeLessThanOrEqual(0)
      expect(at(h, origin.y, translate.y)).toBeGreaterThanOrEqual(h)
    }
  })

  it('트리 배율은 1을 넘지 않는다', () => {
    expect(treeZoomFor(900, 900).treeScale).toBe(1)
  })
})
