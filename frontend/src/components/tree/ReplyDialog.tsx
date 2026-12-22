import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ApiError } from '@/api/client'
import type { ReplyDecoration } from '@/api/types'
import { openReply, queryKeys, treeQuery } from '@/api/queries'
import { LetterSave } from '@/components/common/LetterSave'
import { PixelImage } from '@/components/common/PixelImage'
import { LetterBody, LetterDialog } from '@/components/common/LetterDialog'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

interface ReplyDialogProps {
  treeId: string
  decoration: ReplyDecoration
  onClose: (pokemonName?: string) => void
}

/**
 * 내 트리의 포켓몬 답장 하나를 연다 (US-15, TD-26). 처음 열면 서버가 연 시각을 기록하고,
 * 다시 열어도 같은 답장을 보여 준다. 답장은 지울 수 없다 (POL-PUB-07)
 */
export function ReplyDialog({ treeId, decoration, onClose }: ReplyDialogProps) {
  const { dexNo } = decoration
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: async () => {
      // 쓰는 중이던 답장은 다시 누를 때마다 최신 목록으로 확인한다.
      if (decoration.ready === false) {
        const tree = await queryClient.fetchQuery({ ...treeQuery(treeId, 0), staleTime: 0 })
        const current = tree.replies?.find((item) => item.dexNo === dexNo)
        if (!current) throw new Error('REPLY_NOT_FOUND')
        if (current.ready === false) return null
      }
      try {
        return await openReply(treeId, dexNo)
      } catch (error) {
        if (error instanceof ApiError && error.status === 409 && error.code === 'REPLY_NOT_READY') {
          // 목록을 받은 뒤 문구가 사라졌다. 다음 클릭에서도 준비 여부를 확인한다.
          void queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
          return null
        }
        throw error
      }
    },
    // "새 답장" 표시를 지운다
    onSuccess: (data) => {
      if (data) return queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
    },
  })
  const { mutate } = mutation

  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    mutate()
  }, [mutate])

  const reply = mutation.data
  const pokemon = reply === null ? decoration.pokemon : reply?.pokemon
  useTrackOnce('reveal_open', { letter_kind: 'reply', pokemon_dex_no: dexNo }, !!reply)

  return (
    <LetterDialog
      onClose={() => onClose(reply?.pokemon.name)}
      className="items-center text-center"
      placeholder={{
        title: mutation.isError ? strings.reply.openFailed : strings.common.loading,
        description: strings.reply.unread,
      }}
    >
      {pokemon && (
        <>
          <span className="relative -my-2 size-28 overflow-hidden">
            <PixelImage
              src={pokemon.imageUrl}
              alt={pokemon.name}
              width={spriteSize.pokemon.width}
              height={spriteSize.pokemon.height}
              scale={1}
              smooth
              className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-125"
            />
          </span>
          <DialogHeader>
            <DialogTitle className="text-lg">{strings.reply.title(pokemon.name)}</DialogTitle>
          </DialogHeader>
          <LetterBody>{reply?.text ?? strings.reply.pending}</LetterBody>
          {reply && (
            // 쓰는 중 안내는 저장하지 않는다. 답장 문구가 있을 때만 버튼이 보인다 (#151)
            <LetterSave
              letter={{
                kind: 'reply',
                title: strings.reply.title(pokemon.name),
                content: reply.text,
                date: reply.repliedAt,
                imageUrl: pokemon.imageUrl,
              }}
            />
          )}
        </>
      )}
    </LetterDialog>
  )
}
