/** 잘라 낸 스프라이트. 실패하면(이미지 오류, 다른 도메인 제한) null */
export type TrimmedSprite = { url: string; width: number; height: number } | null

const cache = new Map<string, Promise<TrimmedSprite>>()

/** 이 값보다 불투명한 픽셀만 그림으로 본다. 옅은 그림자는 크기에 넣지 않는다 */
const ALPHA_THRESHOLD = 128

/**
 * 스프라이트의 투명한 여백을 잘라 낸다. 볼 이미지는 출처마다 캔버스 크기(30·32·160px)와 여백이 달라서,
 * 캔버스 크기대로 그리면 같은 칸에서도 볼 크기가 제각각이 된다. 보이는 그림만 남겨 같은 칸에 꽉 채운다.
 * 결과는 주소마다 한 번만 만든다. 다른 도메인 이미지는 그 서버가 허용(CORS)할 때만 읽을 수 있다
 */
export function trimSprite(src: string): Promise<TrimmedSprite> {
  const cached = cache.get(src)
  if (cached) return cached
  const promise = new Promise<TrimmedSprite>((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext('2d')
        if (!context) return resolve(null)
        context.drawImage(image, 0, 0)
        const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
        let [left, top, right, bottom] = [width, height, -1, -1]
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            if (data[(y * width + x) * 4 + 3] > ALPHA_THRESHOLD) {
              left = Math.min(left, x)
              right = Math.max(right, x)
              top = Math.min(top, y)
              bottom = Math.max(bottom, y)
            }
          }
        }
        if (right < 0) return resolve(null)
        const trimmed = document.createElement('canvas')
        trimmed.width = right - left + 1
        trimmed.height = bottom - top + 1
        trimmed.getContext('2d')?.drawImage(canvas, -left, -top)
        resolve({ url: trimmed.toDataURL(), width: trimmed.width, height: trimmed.height })
      } catch {
        // 다른 도메인이 허용하지 않아 픽셀을 읽을 수 없으면 원본을 그대로 쓴다
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = src
  })
  cache.set(src, promise)
  return promise
}
