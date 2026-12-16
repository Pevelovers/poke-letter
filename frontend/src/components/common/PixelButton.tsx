import type { ComponentProps } from 'react'
import { Slot } from 'radix-ui'

import { cn } from '@/lib/utils'

import { pixelFrameStyle } from './pixel-frame'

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
