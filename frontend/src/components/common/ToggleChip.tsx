import { useState } from 'react'

import { cn } from '@/lib/utils'

import { pixelBorder, pixelFill } from './pixel-border'
import { pixelFrameStyle } from './pixel-frame'

interface ToggleChipProps {
  label: string
  /** 글자 대신 보여 줄 그림. 불러오지 못하면 글자를 보여 준다. 화면 읽기 이름은 `label`이다 */
  iconUrl?: string
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
}

/** 필터용 켜고 끄는 칩. 여러 개를 함께 켤 수 있다 */
export function ToggleChip({ label, iconUrl, pressed, onPressedChange }: ToggleChipProps) {
  const [iconFailed, setIconFailed] = useState(false)
  const icon = iconFailed ? undefined : iconUrl
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={icon ? label : undefined}
      title={icon ? label : undefined}
      onClick={() => onPressedChange(!pressed)}
      // 아이콘은 모서리를 각지게 보이도록 칸을 둥글리지 않고 그림을 10% 키워 가장자리를 잘라 낸다.
      // 글자 칩은 도트 모서리다. 켜면 가득 채우고, 끄면 밝은 바탕이다
      className={cn(
        'shrink-0 outline-none select-none focus-visible:brightness-90',
        icon
          ? cn('aspect-square w-full', pressed && 'ring-3 ring-foreground')
          : cn(
              'h-9 px-1 font-game text-sm',
              pressed ? 'text-primary-foreground' : 'text-[#484848]',
            ),
      )}
      style={
        icon
          ? undefined
          : pressed
            ? pixelFrameStyle(pixelBorder.primary)
            : pixelFrameStyle(pixelBorder.dialog, pixelFill)
      }
    >
      {icon ? (
        <span className="block size-full overflow-hidden">
          <img
            src={icon}
            alt=""
            className="size-full scale-110"
            onError={() => setIconFailed(true)}
          />
        </span>
      ) : (
        label
      )}
    </button>
  )
}
