import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** 도트 한 칸 크기(px). 외곽선 두께와 모서리 계단이 이 단위를 따른다 */
const DOT = 3

/**
 * 모서리를 도트로 둥글게 깎는 clip-path. `profile[i]`는 위(아래)에서 i번째 도트 줄을 안쪽으로 몇 칸 들일지다.
 * 예: [4, 2, 1, 1]이면 4줄에 걸쳐 4·2·1·1칸씩 들어가 둥근 도트 모서리가 된다
 */
function pixelCorners(profile: number[], dot = DOT): string {
  const px = (n: number) => `${n * dot}px`
  const end = (n: number) => `calc(100% - ${n * dot}px)`
  const rows = profile.length
  // 왼쪽 위 모서리를 위에서 아래로 따라가는 점들 (x는 들임, y는 줄)
  const topLeft: Array<[number, number]> = []
  profile.forEach((inset, row) => {
    topLeft.push([inset, row], [inset, row + 1])
  })
  topLeft.push([0, rows])
  const points = [
    ...topLeft.map(([x, y]) => `${px(x)} ${px(y)}`).reverse(), // 왼쪽 위: 아래 → 위
    ...topLeft.map(([x, y]) => `${end(x)} ${px(y)}`), // 오른쪽 위: 위 → 아래
    ...topLeft.map(([x, y]) => `${end(x)} ${end(y)}`).reverse(), // 오른쪽 아래: 아래 → 위 순서로 뒤집어 이어 그린다
    ...topLeft.map(([x, y]) => `${px(x)} ${end(y)}`), // 왼쪽 아래
  ]
  return `polygon(${points.join(', ')})`
}

/** 바깥 테두리 모서리 (4줄) */
const OUTER_CORNER = [4, 2, 1, 1]
/** 흰 글상자 모서리. 테두리 두께가 모서리에서도 1도트로 이어지게 한 줄 덜 깎는다 */
const INNER_CORNER = [2, 1]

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
 * - 글자 20px, 줄 간격 1.35, 높이는 글자 두 줄 분량. 한 줄짜리 글도 첫 줄에서 시작한다(세로 가운데 아님)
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
        className="flex min-h-[calc(2lh+1rem)] items-start bg-[#f8f8f8] py-2 pr-12 pl-7 text-xl leading-[1.35] text-[#484848]"
        style={{ clipPath: pixelCorners(INNER_CORNER), boxShadow: stripes() }}
      >
        {children}
      </div>
    </div>
  )
}
