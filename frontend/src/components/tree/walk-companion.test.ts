import { blocked, preferredDepth } from './walk-companion'

it('큰 그림일수록 뒷줄에 서고 가로로 긴 그림도 너비를 반영한다', () => {
  const depth = (width: number, height: number) =>
    preferredDepth({ width, height, centerX: 48, centerY: 48 })
  expect([depth(39, 46), depth(54, 60), depth(74, 80), depth(72, 40)]).toEqual([0, 8, 16, 16])
})

it('같은 줄에서는 접근만 막고, 떨어지거나 다른 줄로 비켜 가는 이동은 허용한다', () => {
  const self = { x: 0, depth: 8, width: 60 }
  const group = new Set([self, { x: 35, depth: 8, width: 60 }])
  expect(blocked(group, self, 1, 8)).toBe(true)
  expect(blocked(group, self, -1, 8)).toBe(false)
  expect(blocked(group, self, 1, 0)).toBe(false)
})
