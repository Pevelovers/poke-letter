import type { ReactNode } from 'react'

import { DOT, INNER_CORNER, OUTER_CORNER, pixelCorners } from '@/lib/pixel-corners'
import { cn } from '@/lib/utils'

/** 회청색 띠. 오른쪽(바깥)부터 진한 색 → 밝은 색. 가장 밝은 띠는 외곽선과 같은 두께, 그다음은 1.5배 */
const STRIPE = { dark: '#99A8B0', mid: '#B7C4CC', light: '#D9DFE6' } as const
const LIGHT_WIDTH = DOT
const MID_WIDTH = DOT * 1.5
const RIGHT_DARK_WIDTH = 28
const LEFT_DARK_WIDTH = 6

/** inset 그림자를 쌓아 띠를 그린다. 먼저 적은 것이 위에 그려지므로 바깥 띠부터 적는다 */
function stripes(): string {
  const side = (sign: 1 | -1, darkWidth: number) => [
    `inset ${sign * darkWidth}px 0 0 ${STRIPE.dark}`,
    `inset ${sign * (darkWidth + MID_WIDTH)}px 0 0 ${STRIPE.mid}`,
    `inset ${sign * (darkWidth + MID_WIDTH + LIGHT_WIDTH)}px 0 0 ${STRIPE.light}`,
  ]
  return [...side(-1, RIGHT_DARK_WIDTH), ...side(1, LEFT_DARK_WIDTH)].join(', ')
}

/**
 * 게임 대화상자 모양의 틀 (랜딩 헤드라인). 그림 파일 없이 CSS로 그린다.
 * - 진한 회색 외곽선(1도트), 모서리는 도트로 둥글게 깎는다
 * - 흰 글상자 양쪽에 회청색 띠 세 줄(오른쪽이 넓다). 띠는 직선으로 나눈다
 * - 글자 16px, 줄 간격 1.35, 높이는 글자 두 줄 분량. 한 줄짜리 글도 첫 줄에서 시작한다(세로 가운데 아님)
 */
export function DialogFrame({
  children,
  className,
  onClick,
}: {
  children: ReactNode
  className?: string
  /** 대화상자를 눌렀을 때 (글자 나오기 건너뛰기 등) */
  onClick?: () => void
}) {
  return (
    <div
      className={cn('bg-[#606868]', className)}
      onClick={onClick}
      style={{ padding: DOT, clipPath: pixelCorners(OUTER_CORNER) }}
    >
      <div
        className="flex min-h-[calc(2lh+1rem)] items-start bg-[#f8f8f8] py-2 pr-12 pl-7 text-base leading-[1.35] text-[#484848]"
        style={{ clipPath: pixelCorners(INNER_CORNER), boxShadow: stripes() }}
      >
        {children}
      </div>
    </div>
  )
}
