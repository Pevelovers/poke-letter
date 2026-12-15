import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { openReply, queryKeys } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

interface ReplyDialogProps {
  treeId: string
  dexNo: number
  onClose: () => void
}

/**
 * 내 트리의 포켓몬 답장 하나를 연다 (US-15, TD-26). 처음 열면 서버가 연 시각을 기록하고,
 * 다시 열어도 같은 답장을 보여 준다. 답장은 지울 수 없다 (POL-PUB-07)
 */
export function ReplyDialog({ treeId, dexNo, onClose }: ReplyDialogProps) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => openReply(treeId, dexNo),
    // "새 답장" 표시를 지운다
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) }),
  })
  const { mutate } = mutation

  useEffect(() => {
    mutate()
  }, [mutate])

  const reply = mutation.data

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85svh] flex-col items-center gap-3 text-center sm:max-w-md">
        {reply ? (
          <>
            <span className="relative -my-2 size-28 overflow-hidden">
              <PixelImage
                src={reply.pokemon.imageUrl}
                alt={reply.pokemon.name}
                width={spriteSize.pokemon.width}
                height={spriteSize.pokemon.height}
                scale={1}
                smooth
                className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-125"
              />
            </span>
            <DialogHeader>
              <DialogTitle className="text-lg">
                {strings.reply.title(reply.pokemon.name)}
              </DialogTitle>
            </DialogHeader>
            <DialogDescription className="overflow-y-auto text-base leading-relaxed break-words whitespace-pre-wrap text-foreground select-text">
              {reply.text}
            </DialogDescription>
          </>
        ) : (
          <DialogHeader>
            <DialogTitle className="text-lg">
              {mutation.isError ? strings.reply.openFailed : strings.common.loading}
            </DialogTitle>
            <DialogDescription className="sr-only">{strings.reply.unread}</DialogDescription>
          </DialogHeader>
        )}
      </DialogContent>
    </Dialog>
  )
}
