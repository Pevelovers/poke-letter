import type { ReactNode } from 'react'

import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface ContentDialogProps {
  /** 주면 열려 있는 창이고, 닫을 때(X, Esc, 바깥 영역) 부른다 */
  onClose?: () => void
  /** `onClose` 대신 창을 여는 버튼을 준다. 여닫기는 창이 알아서 한다 */
  trigger?: ReactNode
  /** 정렬 등 창마다 다른 모양 */
  className?: string
  children: ReactNode
}

/**
 * 내용을 보여 주는 창 (편지, 답장, 처리방침, 잠긴 장식). 화면 높이를 넘지 않는 세로 배치이며,
 * 긴 본문은 안에서 `overflow-y-auto`로 스크롤한다
 */
export function ContentDialog({ onClose, trigger, className, children }: ContentDialogProps) {
  return (
    <Dialog {...(onClose && { open: true, onOpenChange: (open) => !open && onClose() })}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className={cn('flex max-h-[85svh] flex-col gap-3 sm:max-w-md', className)}>
        {children}
      </DialogContent>
    </Dialog>
  )
}
