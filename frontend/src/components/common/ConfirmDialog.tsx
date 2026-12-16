import type { ReactNode } from 'react'

import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { AlertDialog, AlertDialogContent, AlertDialogHeader } from '@/components/ui/alert-dialog'
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui'

interface ConfirmDialogProps {
  open: boolean
  /** 취소, Esc, 바깥 영역을 눌러 닫을 때. 요청 중(`pending`)에는 부르지 않는다 */
  onClose: () => void
  /** 가운데 정렬로 놓는 머리 부분. `AlertDialogTitle`과 `AlertDialogDescription`을 담는다 */
  header: ReactNode
  /** 실패 안내. 창은 그대로 둔다 */
  error?: string | null
  cancelLabel: string
  confirmLabel: string
  /** 확인을 눌러도 창은 닫히지 않는다. 닫는 것은 부르는 쪽이 정한다 */
  onConfirm: () => void
  /** 되돌리기 어려운 행동은 빨간 버튼이다 */
  danger?: boolean
  pending?: boolean
  pendingLabel?: string
}

/**
 * 예/아니오를 묻는 창 (탈퇴, 메시지 삭제, 신고, 포켓몬 맡기기).
 * 글자는 가운데 정렬, 버튼은 도트 버튼 두 개를 가로로 놓는다. 요청 중에는 닫히지 않는다
 */
export function ConfirmDialog({
  open,
  onClose,
  header,
  error,
  cancelLabel,
  confirmLabel,
  onConfirm,
  danger = false,
  pending = false,
  pendingLabel,
}: ConfirmDialogProps) {
  const close = () => {
    if (!pending) onClose()
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && close()}>
      {/* size="sm"이면 PC 폭에서도 왼쪽 정렬로 바뀌지 않고 가운데 정렬을 유지한다 */}
      <AlertDialogContent size="sm" onOverlayClick={close}>
        <AlertDialogHeader className="place-items-center text-center">{header}</AlertDialogHeader>
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <AlertDialogPrimitive.Cancel asChild>
            <PixelButton border={pixelBorder.dialog} fill={pixelFill} disabled={pending}>
              {cancelLabel}
            </PixelButton>
          </AlertDialogPrimitive.Cancel>
          {/* AlertDialogAction은 누르면 창을 닫으므로, 결과를 기다릴 수 있게 일반 버튼을 쓴다 */}
          <PixelActionButton
            type="button"
            border={danger ? pixelBorder.red : pixelBorder.primary}
            onClick={onConfirm}
            pending={pending}
            pendingLabel={pendingLabel}
          >
            {confirmLabel}
          </PixelActionButton>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
