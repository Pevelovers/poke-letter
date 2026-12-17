import { spriteShadow, spriteSize } from '@/config/assets'

/** 그림에서 발이 닿는 자리. 원본 도트 그림(96×96) 기준 px */
export interface Footprint {
  /** 색이 있는 가장 아래 줄의 바로 밑 */
  bottom: number
  /** 발 부분(그림 높이의 아래 1/4)의 폭 */
  width: number
  centerX: number
}

/** 그림을 읽지 못했을 때 쓰는 보통 크기 포켓몬의 값 */
export const DEFAULT_FOOTPRINT: Footprint = { bottom: 80, width: 40, centerX: 48 }

/** 이보다 옅은 점은 그림이 아닌 것으로 본다 */
const ALPHA_THRESHOLD = 8

/** RGBA 픽셀에서 발 자리를 찾는다. 모두 투명하면 null */
export function findFootprint(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Footprint | null {
  const opaque = (x: number, y: number) => pixels[(y * width + x) * 4 + 3] > ALPHA_THRESHOLD
  let top = height
  let bottom = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (opaque(x, y)) {
        top = Math.min(top, y)
        bottom = y + 1
      }
    }
  }
  if (bottom === 0) return null

  let left = width
  let right = 0
  for (let y = bottom - Math.ceil((bottom - top) / 4); y < bottom; y++) {
    for (let x = 0; x < width; x++) {
      if (opaque(x, y)) {
        left = Math.min(left, x)
        right = Math.max(right, x + 1)
      }
    }
  }
  return { bottom, width: right - left, centerX: (left + right) / 2 }
}

/** 발 자리에 놓을 그림자의 위치와 크기 */
export function shadowBox({ bottom, width, centerX }: Footprint) {
  const { widthRatio, minWidth, maxWidth, flatness, offsetY } = spriteShadow
  const shadowWidth = Math.round(Math.min(maxWidth, Math.max(minWidth, width * widthRatio)))
  const shadowHeight = Math.max(2, Math.round(shadowWidth * flatness))
  return {
    left: centerX - shadowWidth / 2,
    top: bottom - shadowHeight / 2 + offsetY,
    width: shadowWidth,
    height: shadowHeight,
  }
}

const cache = new Map<string, Promise<Footprint>>()

function measure(src: string) {
  return new Promise<Footprint>((resolve) => {
    const { width, height } = spriteSize.pokemon
    const image = new Image()
    // 다른 출처의 그림은 CORS로 받아야 픽셀을 읽을 수 있다
    image.crossOrigin = 'anonymous'
    image.onerror = () => resolve(DEFAULT_FOOTPRINT)
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        context?.drawImage(image, 0, 0, width, height)
        const pixels = context?.getImageData(0, 0, width, height).data
        resolve((pixels && findFootprint(pixels, width, height)) || DEFAULT_FOOTPRINT)
      } catch {
        resolve(DEFAULT_FOOTPRINT)
      }
    }
    image.src = src
  })
}

/** 그림마다 한 번만 잰다 */
export function loadFootprint(src: string) {
  let result = cache.get(src)
  if (!result) {
    result = measure(src)
    cache.set(src, result)
  }
  return result
}
