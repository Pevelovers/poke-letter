import { useQuery } from '@tanstack/react-query'

import { ownerMessageQuery } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { DeleteMessageButton } from '@/components/tree/DeleteMessageButton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { formatDateTime } from '@/lib/time'

interface MessageDialogProps {
  treeId: string
  messageId: number
  onClose: () => void
  /** 지운 뒤 부른다 (창은 이어서 닫는다) */
  onDeleted?: () => void
}

/**
 * 공개 후 트리 주인이 장식을 눌러 친구 메시지를 연다 (US-06). 포켓몬과 메시지를 보여 준다.
 * 이로치면 반짝이고 이로치 이미지가 온다. 개봉 연출은 P1이라 지금은 창으로만 연다. 지우기도 여기서 한다 (POL-MSG-06)
 */
export function MessageDialog({ treeId, messageId, onClose, onDeleted }: MessageDialogProps) {
  const message = useQuery(ownerMessageQuery(treeId, messageId))

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85svh] flex-col items-center gap-3 text-center sm:max-w-md">
        {message.data ? (
          <>
            <Sparkle active={message.data.shiny}>
              <span className="relative -my-2 block size-28 overflow-hidden">
                <PixelImage
                  src={message.data.character.imageUrl}
                  alt={message.data.character.name}
                  width={spriteSize.pokemon.width}
                  height={spriteSize.pokemon.height}
                  scale={1}
                  smooth
                  className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-125"
                />
              </span>
            </Sparkle>
            <DialogHeader>
              <DialogTitle className="text-lg">
                {strings.message.from(message.data.nickname)}
              </DialogTitle>
              {message.data.shiny && (
                <p className="font-game text-base text-accent-foreground">
                  {strings.picker.shinyName(message.data.character.name)}
                </p>
              )}
            </DialogHeader>
            <DialogDescription className="w-full overflow-y-auto text-base leading-relaxed break-words whitespace-pre-wrap text-foreground select-text">
              {message.data.content}
            </DialogDescription>
            <p className="self-end text-xs text-muted-foreground">
              {formatDateTime(message.data.createdAt)}
            </p>
            <DeleteMessageButton
              treeId={treeId}
              messageId={messageId}
              onDeleted={() => {
                onDeleted?.()
                onClose()
              }}
            />
          </>
        ) : (
          <DialogHeader>
            <DialogTitle className="text-lg">
              {message.isError ? strings.message.loadFailed : strings.common.loading}
            </DialogTitle>
            <DialogDescription className="sr-only">{strings.message.from('')}</DialogDescription>
          </DialogHeader>
        )}
      </DialogContent>
    </Dialog>
  )
}
