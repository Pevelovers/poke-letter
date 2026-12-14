import { useEffect, useState } from 'react'

import { assets } from '@/config/assets'
import { trimSprite, type TrimmedSprite } from '@/lib/trim-sprite'

interface BallImageProps {
  src: string
  alt: string
  /** 그릴 칸의 한 변(px). 볼은 여백을 잘라 이 칸에 꽉 맞춘다 */
  size: number
}

/**
 * 트리의 볼 장식 그림. 볼 이미지마다 여백이 달라 크기가 제각각으로 보이므로, 보이는 그림만 잘라 같은 크기로 그린다.
 * 잘라 내기 전(첫 순간)이나 잘라 낼 수 없으면 원본을 같은 칸에 맞춰 그린다. 불러오지 못하면 기본 오너먼트로 대신한다
 */
export function BallImage({ src, alt, size }: BallImageProps) {
  const [trimmed, setTrimmed] = useState<{ src: string; sprite: TrimmedSprite } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    void trimSprite(src).then((sprite) => {
      if (alive) setTrimmed({ src, sprite })
    })
    return () => {
      alive = false
    }
  }, [src])

  const sprite = trimmed?.src === src ? trimmed.sprite : null
  return (
    <img
      src={failed ? assets.defaultOrnament : (sprite?.url ?? src)}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      // 잘라 내기용 요청(CORS)과 같은 방식으로 받아야 브라우저 캐시가 섞여 픽셀 읽기가 막히지 않는다
      crossOrigin="anonymous"
      onError={() => setFailed(true)}
      // 기본 스타일(img max-width: 100%) 때문에 볼이 짧은 닉네임 폭에 맞춰 줄어들던 것을 막는다
      className="pixelated inline-block max-w-none object-contain select-none"
      style={{ width: size, height: size }}
    />
  )
}
