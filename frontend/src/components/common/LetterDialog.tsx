import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Dialog } from 'radix-ui'
import { assets, spriteSize } from '@/config/assets'
import { useLetterDelivery } from '@/hooks/useLetterDelivery'
import { PixelImage } from './PixelImage'
import { SpriteShadow } from './SpriteShadow'
import { PixelButton } from './PixelButton'
import { pixelBorder, pixelFill } from './pixel-border'
import { TypingDialog } from './TypingDialog'
import { strings } from '@/config/strings'
import { LetterSlot } from './letter-slot'

import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { scrollFog } from '@/lib/scroll-fog'
import { formatDateTime } from '@/lib/time'
import { cn } from '@/lib/utils'

interface LetterDialogProps {
  letterKey: string
  onClose: () => void
  error?: string
  pending?: boolean
  onCancel?: () => void
  className?: string
  /** 편지를 불러왔을 때의 내용. 본문은 `LetterBody`, 날짜는 `LetterDate`를 쓴다 */
  children?: ReactNode
}

// 게임 화면 안에 직접 그린다. 저장 미리보기와 신고·삭제 확인만 별도 모달로 연다.
export function LetterDialog(props: LetterDialogProps) {
  return <LetterContent key={props.letterKey} {...props} />
}

function LetterContent({
  letterKey,
  onClose,
  onCancel,
  error,
  pending,
  className,
  children,
}: LetterDialogProps) {
  const { paper: slot, actions } = useContext(LetterSlot)
  const arrived = useLetterDelivery(letterKey)
  const delivering = !error && (!arrived || !children)
  const close = delivering && onCancel ? onCancel : onClose
  const paper = (
    <Dialog.Root
      modal={false}
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <Dialog.Content
        className={cn('letter-paper', className)}
        aria-busy={delivering}
        onInteractOutside={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const el = event.target as HTMLElement
          el.focus({ preventScroll: true })
          el.scrollIntoView?.({ block: 'nearest' })
        }}
      >
        {error ? (
          <DialogHeader>
            <DialogTitle role="alert" className="text-lg">
              {error}
            </DialogTitle>
            <DialogDescription className="sr-only">{strings.common.back}</DialogDescription>
          </DialogHeader>
        ) : delivering ? (
          <>
            <DialogTitle className="sr-only">{strings.landing.delibird}</DialogTitle>
            <DialogDescription className="sr-only">{strings.common.loading}</DialogDescription>
            <div aria-hidden className="letter-lines flex-1" />
            {!arrived && (
              <div className="absolute top-1/2 left-1/2 size-24 -translate-1/2 scale-150">
                <SpriteShadow
                  src={assets.delibird}
                  animationClassName="shadow-delibird delibird-loop"
                />
                <PixelImage
                  src={assets.delibird}
                  alt={strings.landing.delibird}
                  {...spriteSize.pokemon}
                  scale={1}
                  loading="eager"
                  className="delibird-hop delibird-loop relative"
                />
              </div>
            )}
          </>
        ) : (
          children
        )}
      </Dialog.Content>
    </Dialog.Root>
  )
  if (!slot || !actions) return null
  return (
    <>
      {createPortal(
        <>
          {paper}
          {!error && !pending && (
            <TypingDialog as="p" text={strings.letterSave.prompt} className="shrink-0" />
          )}
        </>,
        slot,
      )}
      {createPortal(
        <PixelButton
          type="button"
          className="order-last"
          border={pixelBorder.dialog}
          fill={pixelFill}
          onClick={() => close()}
        >
          {strings.common.back}
        </PixelButton>,
        actions,
      )}
    </>
  )
}

/** 편지 본문. 창이 한도에 닿으면 줄어들고, 넘치면 위아래를 흐리게 하며 스크롤한다 */
export function LetterBody({ children }: { children: ReactNode }) {
  return (
    <DialogDescription
      tabIndex={0}
      ref={scrollFog}
      className="letter-lines scroll-fog min-h-0 w-full overflow-y-auto overscroll-contain text-left text-base leading-relaxed break-words whitespace-pre-wrap text-foreground select-text [--fog-size:16px]"
    >
      {children}
    </DialogDescription>
  )
}

export function LetterDate({ value }: { value: string }) {
  return <p className="text-right text-xs text-muted-foreground">{formatDateTime(value)}</p>
}
