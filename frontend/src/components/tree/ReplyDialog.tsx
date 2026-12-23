import { useQuery, useQueryClient } from '@tanstack/react-query'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ApiError } from '@/api/client'
import type { ReplyDecoration } from '@/api/types'
import { letterCache, openReply, queryKeys, treeQuery } from '@/api/queries'
import { LetterSave } from '@/components/common/LetterSave'
import { PixelImage } from '@/components/common/PixelImage'
import { LetterBody, LetterDate, LetterDialog } from '@/components/common/LetterDialog'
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
  const result = useQuery({
    queryKey: queryKeys.reply(treeId, dexNo),
    ...letterCache,
    // 작성 중이던 답장은 다시 열 때마다 확인한다. 열기 요청을 자동 재시도하지 않는다.
    staleTime: (query) => (query.state.data === null ? 0 : Infinity),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () => {
      // 쓰는 중이던 답장은 다시 누를 때마다 최신 목록으로 확인한다.
      if (decoration.ready === false) {
        const tree = await queryClient.fetchQuery({ ...treeQuery(treeId, 0), staleTime: 0 })
        const current = tree.replies?.find((item) => item.dexNo === dexNo)
        if (!current) throw new Error('REPLY_NOT_FOUND')
        if (current.ready === false) return null
      }
      try {
        const data = await openReply(treeId, dexNo)
        if (!decoration.opened)
          void queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
        return data
      } catch (error) {
        if (error instanceof ApiError && error.status === 409 && error.code === 'REPLY_NOT_READY') {
          // 목록을 받은 뒤 문구가 사라졌다. 다음 클릭에서도 준비 여부를 확인한다.
          void queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
          return null
        }
        throw error
      }
    },
  })

  const reply =
    result.isError || (result.isFetching && result.data === null) ? undefined : result.data
  const pokemon = reply === null ? decoration.pokemon : reply?.pokemon
  useTrackOnce('reveal_open', { letter_kind: 'reply', pokemon_dex_no: dexNo }, !!reply)

  return (
    <LetterDialog
      letterKey={`reply:${treeId}:${dexNo}`}
      onClose={() => onClose(reply?.pokemon.name)}
      className="items-center text-center"
      error={result.isError ? strings.reply.openFailed : undefined}
      pending={reply === null}
      onCancel={() => onClose()}
    >
      {pokemon && (
        <>
          <div className="letter-heading">
            <span className="relative size-14 overflow-hidden">
              <PixelImage
                src={pokemon.imageUrl}
                alt={pokemon.name}
                width={spriteSize.pokemon.width}
                height={spriteSize.pokemon.height}
                scale={1}
                smooth
                className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-[0.65]"
              />
            </span>
            <DialogHeader>
              <DialogTitle className="text-lg">{strings.reply.title(pokemon.name)}</DialogTitle>
            </DialogHeader>
          </div>
          <LetterBody>{reply?.text ?? strings.reply.pending}</LetterBody>
          {reply && <LetterDate value={reply.repliedAt} />}
          {reply && (
            // 쓰는 중 안내는 저장하지 않는다. 답장 문구가 있을 때만 버튼이 보인다 (#151)
            <LetterSave
              letter={{
                kind: 'reply',
                id: dexNo,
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
