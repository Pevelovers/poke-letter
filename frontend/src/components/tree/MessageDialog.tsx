import { useQuery } from '@tanstack/react-query'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ownerMessageQuery } from '@/api/queries'
import { LetterSave } from '@/components/common/LetterSave'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { DeleteMessageButton } from '@/components/tree/DeleteMessageButton'
import { LetterBody, LetterDate, LetterDialog } from '@/components/common/LetterDialog'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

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
  useTrackOnce('reveal_open', { letter_kind: 'friend' }, message.isSuccess)

  return (
    <LetterDialog
      letterKey={`friend:${treeId}:${messageId}`}
      onClose={onClose}
      className="items-center text-center"
      error={message.isError ? strings.message.loadFailed : undefined}
    >
      {message.data && (
        <>
          <div className="letter-heading">
            <Sparkle spriteSrc={message.data.character.imageUrl} active={message.data.shiny}>
              <span className="relative block size-14 overflow-hidden">
                <PixelImage
                  src={message.data.character.imageUrl}
                  alt={message.data.character.name}
                  width={spriteSize.pokemon.width}
                  height={spriteSize.pokemon.height}
                  scale={1}
                  smooth
                  className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-[0.65]"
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
          </div>
          <LetterBody>{message.data.content}</LetterBody>
          <LetterDate value={message.data.createdAt} />
          <LetterSave
            // 창과 같이 보낸 사람, 색이 다르면 그 이름, 포켓몬 그림, 본문, 보낸 시각을 담는다 (#151)
            letter={{
              kind: 'received',
              id: messageId,
              title: strings.message.from(message.data.nickname),
              subtitle: message.data.shiny
                ? strings.picker.shinyName(message.data.character.name)
                : undefined,
              content: message.data.content,
              date: message.data.createdAt,
              imageUrl: message.data.character.imageUrl,
            }}
          >
            <DeleteMessageButton
              treeId={treeId}
              messageId={messageId}
              onDeleted={() => {
                onDeleted?.()
                onClose()
              }}
            />
          </LetterSave>
        </>
      )}
    </LetterDialog>
  )
}
