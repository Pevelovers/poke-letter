import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'

import { deleteMessage, queryKeys } from '@/api/queries'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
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
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-destructive"
        onClick={() => {
          mutation.reset()
          setOpen(true)
        }}
      >
        <Trash2 aria-hidden />
        {text.open}
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (mutation.isPending) return
          setOpen(next)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription>{text.description}</AlertDialogDescription>
          </AlertDialogHeader>
          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {text.failed}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>{text.cancel}</AlertDialogCancel>
            {/* AlertDialogAction은 누르면 창을 닫으므로, 결과를 기다리도록 일반 버튼을 쓴다 */}
            <Button
              variant="destructive"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? text.pending : text.confirm}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
