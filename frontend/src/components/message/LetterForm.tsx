import type { FormEventHandler, ReactNode } from 'react'

import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { pixelFrameStyle } from '@/components/common/pixel-frame'
import { TextAreaField } from '@/components/common/TextField'
import { strings } from '@/config/strings'

const CONTENT_MAX = 500

/** 편지와 함께 고르는 것 하나 (장식 볼, 포켓몬, 주력 포켓몬) */
interface LetterPick {
  /** 그림과 이름을 감싸 선택기로 가는 링크. 모양과 안 내용을 받아 `<Link>`로 그려 준다 */
  link: (props: { className: string; children: ReactNode }) => ReactNode
  label: string
  value: string
  image: ReactNode
  randomAriaLabel: string
  randomDisabled: boolean
  onRandom: () => void
}

interface LetterFormProps {
  /** 화면 아래의 보내기 버튼이 `form` 속성으로 가리키는 id */
  id: string
  onSubmit: FormEventHandler<HTMLFormElement>
  /** 편지 칸 위에 놓는 보내는 사람 (닉네임 문구나 입력 칸) */
  sender?: ReactNode
  contentLabel: string
  contentPlaceholder: string
  content: string
  onContentChange: (content: string) => void
  contentError?: string
  /** 편지와 함께 고르는 것. 한 줄에 하나씩 놓는다 */
  picks: LetterPick[]
}

/**
 * 편지 작성 칸 (친구 트리 메시지, 포켓몬에게 편지, 유나이트 작별 편지).
 * 보내는 사람, 편지 내용, 고른 것(그림·이름)과 그 옆의 랜덤 버튼을 한 장에 담는다
 */
export function LetterForm({
  id,
  onSubmit,
  sender,
  contentLabel,
  contentPlaceholder,
  content,
  onContentChange,
  contentError,
  picks,
}: LetterFormProps) {
  return (
    <form
      id={id}
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-2xl bg-background p-4 shadow-sm"
      noValidate
    >
      {sender}
      <TextAreaField
        pixel
        label={contentLabel}
        placeholder={contentPlaceholder}
        value={content}
        onValueChange={onContentChange}
        maxLength={CONTENT_MAX}
        error={contentError}
      />
      {picks.map((pick) => (
        <div
          key={pick.label}
          className="flex items-center gap-2 p-3"
          style={pixelFrameStyle(pixelBorder.input, '#FFFFFF')}
        >
          {pick.link({
            className:
              'flex min-w-0 flex-1 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring',
            children: (
              <>
                <span className="flex size-14 shrink-0 items-center justify-center">
                  {pick.image}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs text-muted-foreground">{pick.label}</span>
                  <span className="font-game text-base break-keep">{pick.value}</span>
                </span>
              </>
            ),
          })}
          <PixelButton
            type="button"
            border={pixelBorder.dialog}
            fill={pixelFill}
            className="w-auto shrink-0 px-4"
            aria-label={pick.randomAriaLabel}
            disabled={pick.randomDisabled}
            onClick={pick.onRandom}
          >
            {strings.random.button}
          </PixelButton>
        </div>
      ))}
    </form>
  )
}
