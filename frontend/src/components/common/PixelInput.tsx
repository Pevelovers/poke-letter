import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

import { pixelFrameStyle } from './pixel-frame'
import { pixelBorder } from './pixel-border'

/** 입력 칸 바탕색. 글자가 잘 보이게 흰색이다 */
const INPUT_FILL = '#FFFFFF'

/**
 * 도트 입력 칸. 도트 버튼(`PixelButton`)과 같은 4계단 도트 모서리에 테두리 1도트(`pixelBorder.input`)를 두른다.
 * 테두리 색은 눌러도(포커스) 바뀌지 않는다. 붉은 포커스 테두리·링은 두지 않는다
 */
export function PixelInput({ className, style, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 px-4 text-base text-[#484848] outline-none placeholder:text-muted-foreground',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      style={{ ...pixelFrameStyle(pixelBorder.input, INPUT_FILL), ...style }}
      {...props}
    />
  )
}

/** 여러 줄 도트 입력 칸. 모양은 `PixelInput`과 같고, 내용이 늘면 높이도 늘어난다 */
export function PixelTextarea({ className, style, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'field-sizing-content min-h-40 w-full min-w-0 resize-none px-4 py-3 text-base text-[#484848] outline-none placeholder:text-muted-foreground',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      style={{ ...pixelFrameStyle(pixelBorder.input, INPUT_FILL), ...style }}
      {...props}
    />
  )
}
