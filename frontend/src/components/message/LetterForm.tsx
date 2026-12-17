import { Collapsible } from 'radix-ui'
import { useEffect, useRef, type FormEventHandler, type ReactNode } from 'react'

import { track } from '@/lib/analytics'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { pixelFrameStyle } from '@/components/common/pixel-frame'
import { TextAreaField } from '@/components/common/TextField'
import { strings } from '@/config/strings'

const CONTENT_MAX = 500

/** 편지와 함께 고르는 것 하나 (장식 볼, 포켓몬, 주력 포켓몬) */
interface LetterPick {
  /** 그림과 이름을 눌렀을 때 선택 칸을 펼치거나 접는다 */
  onToggle: () => void
  /** 선택기를 펼쳤는지 */
  open: boolean
  /** 줄 아래에 펼쳐 보여 줄 선택기. 접혀 있으면 그리지 않는다 */
  panel: ReactNode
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
  // 쓰다가 나간 것과 한 글자도 안 쓰고 나간 것을 구분한다. 내용은 보내지 않는다 (POL-PRV-09)
  const typed = useRef(false)
  const handleContentChange = (value: string) => {
    if (!typed.current && value.trim() !== '') {
      typed.current = true
      track('letter_input')
    }
    onContentChange(value)
  }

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
        onValueChange={handleContentChange}
        maxLength={CONTENT_MAX}
        error={contentError}
      />
      {picks.map((pick) => (
        <PickBlock key={pick.label} pick={pick} />
      ))}
    </form>
  )
}

/** 펼치는 애니메이션(0.2초)이 끝나 높이가 정해진 뒤에 스크롤한다 */
const SCROLL_DELAY_MS = 220

/** 선택 줄 하나와 그 아래 펼치는 선택기. 펼치면 이 자리가 보이도록 화면을 내린다 */
function PickBlock({ pick }: { pick: LetterPick }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!pick.open) return
    const timer = setTimeout(
      () => ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }),
      SCROLL_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [pick.open])

  return (
    // 선택 줄과 펼친 선택기를 도트 테두리 하나로 묶어, 선택기가 이 줄에 딸린 것임을 보여 준다
    <Collapsible.Root
      ref={ref}
      open={pick.open}
      className="flex flex-col"
      style={pixelFrameStyle(pixelBorder.input, '#FFFFFF')}
    >
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          aria-expanded={pick.open}
          onClick={pick.onToggle}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-14 shrink-0 items-center justify-center">{pick.image}</span>
          <span className="flex min-w-0 flex-col">
            <span className="text-xs text-muted-foreground">{pick.label}</span>
            <span className="font-game text-base break-keep">{pick.value}</span>
          </span>
        </button>
        <PixelButton
          type="button"
          border={pixelBorder.dialog}
          fill={pixelFill}
          className="w-auto shrink-0 px-4"
          aria-label={pick.randomAriaLabel}
          disabled={pick.randomDisabled}
          onClick={() => {
            track('random_pick', { pick: pick.label })
            // 랜덤으로 고르면 펼쳐 둔 선택기는 접는다
            if (pick.open) pick.onToggle()
            pick.onRandom()
          }}
        >
          {strings.random.button}
        </PixelButton>
      </div>
      {/* 접을 때도 애니메이션이 끝날 때까지 내용을 남긴다 */}
      <Collapsible.Content className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none">
        <section
          aria-label={pick.label}
          className="mx-3 border-t-[3px] border-dotted border-[#5F6868] py-3"
        >
          {pick.panel}
        </section>
      </Collapsible.Content>
    </Collapsible.Root>
  )
}
