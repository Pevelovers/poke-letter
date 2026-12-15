import type { ComponentProps, CSSProperties } from 'react'
import { Slot } from 'radix-ui'

import { DOT, INNER_CORNER, OUTER_CORNER, pixelCorners } from '@/lib/pixel-corners'
import { cn } from '@/lib/utils'

const solid = (color: string) => `linear-gradient(${color}, ${color})`

/** 색 하나면 같은 색의 그라데이션 한 장으로, 그라데이션이면 그대로 쓴다 */
const layer = (color: string) => (color.startsWith('linear-gradient') ? color : solid(color))

/**
 * 도트 버튼의 바탕을 한 겹씩 쌓아 만든다. 요소 하나만 쓰므로 `asChild`로 링크에도 그대로 입힐 수 있다.
 * - 바깥 모양은 `OUTER_CORNER`(4계단)로 깎는다 (대화상자와 같은 모서리)
 * - 바탕(`fill`)이 없으면 테두리 색(또는 그라데이션)으로 가득 채운다
 * - 바탕이 있으면: 맨 아래에 테두리 색을 깔고 그 위에 바탕색 직사각형들을 계단 모양으로 쌓아 테두리(1도트)만 남긴다.
 *   위·아래 모서리 줄은 `INNER_CORNER`만큼 안쪽으로 들어가, 대화상자(`DialogFrame`)와 같은 계단이 된다
 */
function pixelFrameStyle(border: string, fill?: string): CSSProperties {
  const images: string[] = []
  const positions: string[] = []
  const sizes: string[] = []

  if (fill) {
    const edge = (steps: number) => `${DOT + steps * DOT}px`
    const rows = INNER_CORNER.length
    // 위·아래 계단 줄 (바깥 줄일수록 좁다)
    INNER_CORNER.forEach((inset, row) => {
      const side = edge(inset)
      const size = `calc(100% - ${2 * (DOT + inset * DOT)}px) ${DOT}px`
      images.push(layer(fill), layer(fill))
      positions.push(`${side} ${edge(row)}`, `left ${side} bottom ${edge(row)}`)
      sizes.push(size, size)
    })
    // 가운데: 테두리 1도트만 남기고 가득
    images.push(layer(fill))
    positions.push(`${DOT}px ${edge(rows)}`)
    sizes.push(`calc(100% - ${2 * DOT}px) calc(100% - ${2 * (DOT + rows * DOT)}px)`)
  }
  // 맨 아래: 테두리 색
  images.push(layer(border))
  positions.push('0 0')
  sizes.push('100% 100%')

  return {
    backgroundImage: images.join(', '),
    backgroundPosition: positions.join(', '),
    backgroundSize: sizes.join(', '),
    backgroundRepeat: 'no-repeat',
    clipPath: pixelCorners(OUTER_CORNER),
  }
}

type PixelButtonProps = ComponentProps<'button'> & {
  /** 테두리 색. `pixelBorder`의 값을 쓴다 */
  border: string
  /**
   * 바탕색. 없으면 테두리 색으로 가득 채우고 글자는 밝게(`text-primary-foreground`, 편지 보내기와 같음),
   * 있으면(예: 뒤로 `pixelFill`) 글자는 대화상자와 같은 어두운 색이다
   */
  fill?: string
  /** 링크 등 다른 요소에 모양만 입힌다 (`<PixelButton asChild><Link/></PixelButton>`) */
  asChild?: boolean
}

/**
 * 도트 버튼 (랜딩). 대화상자와 같은 4계단 도트 모서리에 색으로 종류를 구분한다.
 * 기본은 테두리 색으로 가득 채운 버튼(글자는 편지 보내기와 같은 밝은 색)이고, `fill`을 주면 밝은 바탕 버튼(뒤로)이 된다.
 * clip-path가 바깥 그림자·외곽선을 자르므로 눌림·포커스는 밝기로 보인다
 */
export function PixelButton({
  border,
  fill,
  asChild = false,
  className,
  style,
  ...props
}: PixelButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      className={cn(
        'inline-flex h-12 w-full items-center justify-center font-game text-base outline-none select-none',
        fill ? 'text-[#484848]' : 'text-primary-foreground',
        'focus-visible:brightness-90 active:translate-y-px active:brightness-90 disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      style={{ ...pixelFrameStyle(border, fill), ...style }}
      {...props}
    />
  )
}
