import { useEffect, useState, type ReactNode } from 'react'

import { spriteSize } from '@/config/assets'
import { loadSpriteMetrics, type SpriteBounds } from '@/lib/sprite-shadow'
import { cn } from '@/lib/utils'

/** 반짝임 위치(%)와 지연(s). 이로치 표시에 쓴다 (POL-CHR-12) */
const STARS: ReadonlyArray<readonly [left: number, top: number, delay: number]> = [
  [8, 12, 0],
  [78, 6, 0.4],
  [88, 62, 0.8],
  [18, 78, 1.2],
]

/** 자식 요소 위에 반짝이는 별을 띄운다. active가 아니면 자식만 그린다 */
export function Sparkle({
  active,
  children,
  className,
  spriteSrc,
  compact = false,
  small = false,
}: {
  active: boolean
  children: ReactNode
  className?: string
  spriteSrc?: string
  compact?: boolean
  small?: boolean
}) {
  if (!active) return <>{children}</>
  return (
    <span className={cn('relative inline-flex', className)} data-shiny="true">
      {children}
      <Stars key={spriteSrc} src={spriteSrc} small={small} compact={compact} />
    </span>
  )
}

// 96px 스프라이트에서 리자몽의 그림 영역은 (9, 8)부터 74×80px이다.
// 기준보다 큰 그림은 기존 범위 안에 두고 작은 그림은 축별로 좁힌다.
function starArea(bounds: SpriteBounds) {
  const width = Math.min(1, Math.max(0.35, bounds.width / 74))
  const height = Math.min(1, Math.max(0.35, bounds.height / 80))
  const left = (1 - width) / 2 + (bounds.centerX - 46) / spriteSize.pokemon.width
  const top = (1 - height) / 2 + (bounds.centerY - 48) / spriteSize.pokemon.height
  return {
    width: `${width * 100}%`,
    height: `${height * 100}%`,
    left: `${Math.max(0, Math.min(1 - width, left)) * 100}%`,
    top: `${Math.max(0, Math.min(1 - height, top)) * 100}%`,
  }
}

function Stars({ src, small, compact }: { src?: string; small: boolean; compact: boolean }) {
  const [bounds, setBounds] = useState<SpriteBounds>()
  useEffect(() => {
    if (!src) return
    let ignore = false
    void loadSpriteMetrics(src).then((result) => {
      if (!ignore && result) setBounds(result.bounds)
    })
    return () => {
      ignore = true
    }
  }, [src])

  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={bounds && starArea(bounds)}
    >
      {STARS.map(([left, top, delay]) => (
        <span
          key={`${left}-${top}`}
          aria-hidden
          className={cn(
            'pointer-events-none absolute animate-ping text-accent motion-reduce:animate-none',
            small ? 'size-1.5' : 'size-2.5',
          )}
          style={{
            left: `${compact ? 50 + (left - 50) * 0.9 : left}%`,
            top: `${compact ? 50 + (top - 50) * 0.9 : top}%`,
            animationDelay: `${delay}s`,
          }}
        >
          <svg viewBox="0 0 10 10" className="size-full fill-current">
            <path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" />
          </svg>
        </span>
      ))}
    </span>
  )
}
