import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'

import { track } from '@/lib/analytics'
import { deleteMessage, queryKeys } from '@/api/queries'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { strings } from '@/config/strings'

interface DeleteMessageButtonProps {
  treeId: string
  messageId: number
  /** 삭제에 성공한 뒤 부른다. 부모가 열려 있던 창을 닫는다 */
  onDeleted: () => void
}

/**
 * 트리 주인이 받은 메시지를 지운다 (F-TRE-04, POL-MSG-06). 확인 창을 거치고, 즉시 영구 삭제라
 * 되돌릴 수 없음을 알린다. 실패하면 창에 안내만 보여 주고 아무것도 바꾸지 않는다
 */
export function DeleteMessageButton({ treeId, messageId, onDeleted }: DeleteMessageButtonProps) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const mutation = useMutation({
    mutationFn: () => deleteMessage(treeId, messageId),
    onSuccess: async () => {
      track('letter_delete')
      queryClient.removeQueries({ queryKey: queryKeys.ownerMessage(treeId, messageId) })
      // 장식 목록과 메시지 수(내 정보의 트리 요약)를 다시 받는다
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.me }),
      ])
      setOpen(false)
      onDeleted()
    },
  })
  const { messageDelete: text } = strings

  return (
    <>
      <PixelButton
        type="button"
        border={pixelBorder.dialog}
        fill={pixelFill}
        className="min-h-11 flex-1 gap-1 text-destructive"
        onClick={() => {
          mutation.reset()
          setOpen(true)
        }}
      >
        <Trash2 size={18} aria-hidden />
        {text.open}
      </PixelButton>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        header={
          <>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription>{text.description}</AlertDialogDescription>
          </>
        }
        error={mutation.isError ? text.failed : null}
        cancelLabel={text.cancel}
        confirmLabel={text.confirm}
        onConfirm={() => mutation.mutate()}
        danger
        pending={mutation.isPending}
        pendingLabel={text.pending}
      />
    </>
  )
}
