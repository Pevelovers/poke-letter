import { describe, expect, it } from 'vitest'

import { measureSprite, shadowBox } from './sprite-shadow'

/** 지정한 칸만 색이 있는 10×10 그림 */
function pixels(points: ReadonlyArray<readonly [x: number, y: number]>) {
  const data = new Uint8ClampedArray(10 * 10 * 4)
  for (const [x, y] of points) data[(y * 10 + x) * 4 + 3] = 255
  return data
}

describe('measureSprite', () => {
  it('위쪽의 넓은 부분은 빼고 아래 1/4의 폭과 가운데를 잰다', () => {
    const data = pixels([
      [0, 1],
      [9, 1],
      [3, 8],
      [6, 8],
    ])

    expect(measureSprite(data, 10, 10)).toEqual({
      footprint: { bottom: 9, width: 4, centerX: 5 },
      bounds: { width: 10, height: 8, centerX: 5, centerY: 5 },
    })
  })

  it('모두 투명하면 null이다', () => {
    expect(measureSprite(pixels([]), 10, 10)).toBeNull()
  })
})

describe('shadowBox', () => {
  it('발 폭의 70%를 너비로 하고 발 위치에 놓는다', () => {
    expect(shadowBox({ bottom: 80, width: 50, centerX: 48 })).toEqual({
      left: 30.5,
      top: 75.5,
      width: 35,
      height: 7,
    })
  })

  it.each([
    [10, 22],
    [96, 60],
  ])('발 폭이 %ipx면 너비를 %ipx로 제한한다', (width, expected) => {
    expect(shadowBox({ bottom: 80, width, centerX: 48 }).width).toBe(expected)
  })
})
