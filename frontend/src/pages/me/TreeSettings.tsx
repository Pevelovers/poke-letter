import { type PokemonPrivacy } from '@/pages/me/usePokemonPrivacy'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId } from 'react'

import { apiRequest } from '@/api/client'
import type { TreeResponse } from '@/api/types'
import { queryKeys } from '@/api/queries'
import { PokemonPrivacySwitch } from '@/pages/me/PokemonPrivacy'
import { WithdrawButton } from '@/components/auth/WithdrawButton'
import { ContentDialog } from '@/components/common/ContentDialog'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function TreeSettings({
  treeId,
  hidden,
  privacy,
  revealed,
}: {
  treeId: string
  hidden?: boolean
  privacy: PokemonPrivacy
  revealed: boolean
}) {
  const effectId = useId()
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: (hideMessageCount: boolean) =>
      apiRequest<{ hideMessageCount: boolean }>(`/trees/${treeId}/settings`, {
        method: 'PATCH',
        body: { hideMessageCount },
      }),
    onSuccess: async ({ hideMessageCount }) => {
      const key = queryKeys.tree(treeId, 0)
      await client.cancelQueries({ queryKey: key })
      client.setQueryData(key, (old: TreeResponse | undefined) =>
        old?.isOwner ? { ...old, hideMessageCount } : old,
      )
      await client.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
    },
  })

  return (
    <ContentDialog
      trigger={
        <button
          type="button"
          className="self-center px-4 py-2 font-game underline underline-offset-4"
        >
          내 트리 관리
        </button>
      }
      className="overflow-y-auto text-center sm:max-w-sm"
    >
      <DialogHeader>
        <DialogTitle className="text-lg">내 트리 관리</DialogTitle>
        <DialogDescription>편지 수와 보낸 사람 이름을 숨길 수 있어요.</DialogDescription>
      </DialogHeader>
      <div className="flex items-center justify-between gap-3 font-game">
        <span>트리 비공개</span>
        <PixelButton
          type="button"
          role="switch"
          aria-label="트리 비공개"
          aria-describedby={effectId}
          aria-checked={hidden === true}
          border={hidden ? pixelBorder.green : pixelBorder.dialog}
          fill={hidden ? undefined : pixelFill}
          className="h-11 w-24 gap-2"
          disabled={hidden === undefined || save.isPending}
          onClick={() => save.mutate(!hidden)}
        >
          {save.isPending ? '저장 중' : hidden === undefined ? '—' : hidden ? '켜짐' : '꺼짐'}
        </PixelButton>
      </div>
      <p
        id={effectId}
        aria-live="polite"
        className="text-sm break-keep whitespace-pre-line text-muted-foreground"
      >
        {hidden === undefined
          ? null
          : hidden
            ? '방문자에게는 무작위 장식볼 10개만 보여요.\n보낸 사람 이름과 맡긴 포켓몬은 숨겨져요.\n12월 25일 이후에도 그대로 유지돼요.'
            : '방문자에게 장식볼과 보낸 사람 이름이 보여요.\n12월 25일부터는 맡긴 포켓몬도 볼 수 있어요.\n편지 내용은 나만 읽을 수 있어요.'}
      </p>
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          설정을 저장하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
      <PokemonPrivacySwitch privacy={privacy} revealed={revealed} />
      <WithdrawButton />
    </ContentDialog>
  )
}
