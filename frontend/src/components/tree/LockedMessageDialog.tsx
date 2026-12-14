import { DeleteMessageButton } from '@/components/tree/DeleteMessageButton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { strings } from '@/config/strings'

interface LockedMessageDialogProps {
  treeId: string
  messageId: number
  nickname: string
  onClose: () => void
  /** 지운 뒤 부른다 (창은 이어서 닫는다) */
  onDeleted?: () => void
}

/**
 * 공개 전에 내 트리의 장식을 눌렀을 때. 내용은 열 수 없지만 닉네임만 보고 지울 수 있다 (POL-MSG-06, POL-RVL-01)
 */
export function LockedMessageDialog({
  treeId,
  messageId,
  nickname,
  onClose,
  onDeleted,
}: LockedMessageDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex flex-col items-center gap-3 text-center sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">{strings.message.from(nickname)}</DialogTitle>
          <DialogDescription>{strings.me.lockedMessage}</DialogDescription>
        </DialogHeader>
        <DeleteMessageButton
          treeId={treeId}
          messageId={messageId}
          onDeleted={() => {
            onDeleted?.()
            onClose()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
