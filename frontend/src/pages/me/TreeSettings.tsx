import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiRequest } from '@/api/client'
import type { TreeResponse } from '@/api/types'
import { queryKeys } from '@/api/queries'
import { WithdrawButton } from '@/components/auth/WithdrawButton'
import { ContentDialog } from '@/components/common/ContentDialog'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function TreeSettings({ treeId, hidden }: { treeId: string; hidden?: boolean }) {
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
      className="gap-5 sm:max-w-sm"
    >
      <DialogHeader>
        <DialogTitle className="font-game text-xl">내 트리 관리</DialogTitle>
        <DialogDescription>
          비공개를 켜면 방문자에게는 편지 수와 보낸 사람 이름이 숨겨져요. 12월 25일 이후에도 무작위
          장식볼 10개만 보여요.
        </DialogDescription>
      </DialogHeader>
      <div className="flex items-center justify-between gap-3 font-game">
        <span>편지 수 비공개</span>
        <PixelButton
          type="button"
          role="switch"
          aria-label="편지 수 비공개"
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
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          설정을 저장하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
      <div className="flex justify-center border-t pt-4">
        <WithdrawButton />
      </div>
    </ContentDialog>
  )
}
