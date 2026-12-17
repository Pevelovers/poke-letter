import type { ReactNode } from 'react'

import { ContentDialog } from '@/components/common/ContentDialog'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { scrollFog } from '@/lib/scroll-fog'
import { formatDateTime } from '@/lib/time'
import { cn } from '@/lib/utils'

interface LetterDialogProps {
  onClose: () => void
  /** 편지를 아직 보여 줄 수 없을 때(불러오는 중, 실패)의 제목과 화면 읽기용 설명 */
  placeholder: { title: string; description: string }
  className?: string
  /** 편지를 불러왔을 때의 내용. 본문은 `LetterBody`, 날짜는 `LetterDate`를 쓴다 */
  children?: ReactNode
}

/**
 * 편지와 답장을 여는 창 (친구 편지, 공용 편지, 유나이트 편지, 포켓몬 답장).
 * 높이는 글 길이를 따르되 화면의 42.5%까지만 늘어나고, 그보다 긴 본문은 안에서 스크롤한다.
 * 작은 화면에서 본문이 너무 좁아지지 않게 그 한도는 24rem보다 낮추지 않는다 (#349)
 */
export function LetterDialog({ onClose, placeholder, className, children }: LetterDialogProps) {
  return (
    <ContentDialog
      onClose={onClose}
      className={cn('max-h-[min(max(42.5svh,24rem),85svh)]', className)}
    >
      {children || (
        <DialogHeader>
          <DialogTitle className="text-lg">{placeholder.title}</DialogTitle>
          <DialogDescription className="sr-only">{placeholder.description}</DialogDescription>
        </DialogHeader>
      )}
    </ContentDialog>
  )
}

/** 편지 본문. 창이 한도에 닿으면 줄어들고, 넘치면 위아래를 흐리게 하며 스크롤한다 */
export function LetterBody({ children }: { children: ReactNode }) {
  return (
    <DialogDescription
      ref={scrollFog}
      className="scroll-fog min-h-0 w-full overflow-y-auto text-base leading-relaxed break-words whitespace-pre-wrap text-foreground select-text [--fog-size:40px]"
    >
      {children}
    </DialogDescription>
  )
}

export function LetterDate({ value }: { value: string }) {
  return <p className="self-end text-xs text-muted-foreground">{formatDateTime(value)}</p>
}
