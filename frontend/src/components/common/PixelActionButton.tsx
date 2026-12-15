import { LoaderCircle } from 'lucide-react'
import type { ComponentProps } from 'react'

import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder } from '@/components/common/pixel-border'

type PixelActionButtonProps = Omit<ComponentProps<typeof PixelButton>, 'border'> & {
  /** 테두리 색. 기본은 서비스 대표색 */
  border?: string
  /** 요청 중이면 버튼을 막고 pendingLabel을 보여 준다 (중복 전송 방지) */
  pending?: boolean
  pendingLabel?: string
}

/**
 * 도트풍 주요 행동 버튼 (공유하기, 보내기). 모양은 `PixelButton`(랜딩과 같은 도트 모서리)이고
 * `ActionButton`처럼 요청 중이면 막고 안내 문구를 보여 준다
 */
export function PixelActionButton({
  border = pixelBorder.primary,
  pending = false,
  pendingLabel,
  disabled,
  children,
  ...props
}: PixelActionButtonProps) {
  return (
    <PixelButton
      border={border}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className="gap-2"
      {...props}
    >
      {pending ? (
        <>
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {pendingLabel ?? children}
        </>
      ) : (
        children
      )}
    </PixelButton>
  )
}
