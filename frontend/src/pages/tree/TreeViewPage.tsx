import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { ApiError } from '@/api/client'
import { configQuery, treeQuery } from '@/api/queries'
import type { Decoration } from '@/api/types'
import { ActionButton } from '@/components/common/ActionButton'
import { NoIndex } from '@/components/common/NoIndex'
import { RevealBadge } from '@/components/common/RevealBadge'
import { PageLayout } from '@/components/layout/PageLayout'
import { Button } from '@/components/ui/button'
import { DecorationPager } from '@/components/tree/DecorationPager'
import { PokemonPeekDialog } from '@/components/tree/PokemonPeekDialog'
import { TreeScene } from '@/components/tree/TreeScene'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'

/** `/t/:treeId` 공유 링크로 들어온 트리 보기 (US-03, F-TRE-03) */
export function TreeViewPage({ treeId }: { treeId: string }) {
  const [page, setPage] = useState(0)
  const [peek, setPeek] = useState<Decoration | null>(null)
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...treeQuery(treeId, page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)

  if (tree.error instanceof ApiError && tree.error.status === 404) {
    return <TreeNotFound />
  }

  return (
    <PageLayout
      className="gap-5"
      headerRight={
        tree.data?.isOwner && (
          // 주인이 공유 링크로 들어와도 관리 화면으로 갈 수 있다 (US-04 E2)
          <Button variant="ghost" size="sm" asChild>
            <Link to="/me">{strings.treeView.manageMyTree}</Link>
          </Button>
        )
      }
    >
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !tree.data && (
        <p className="py-20 text-center">{strings.common.networkError}</p>
      )}
      {tree.data && (
        <>
          <section className="flex flex-col items-center gap-2 text-center">
            <h1 className="text-2xl">{strings.common.treeTitle(tree.data.ownerNickname)}</h1>
            {config && (
              <RevealBadge revealAt={config.revealAt} revealed={tree.data.revealed} now={now} />
            )}
            <p className="text-sm text-muted-foreground">
              {strings.me.messageCount(tree.data.messageCount)}
            </p>
          </section>

          <TreeScene
            decorations={tree.data.decorations}
            now={now}
            // 공개 후 볼을 누르면 담긴 포켓몬을 보여 준다. 내용은 주인만 읽는다 (#72)
            onDecorationClick={tree.data.revealed ? setPeek : undefined}
          />
          {peek && <PokemonPeekDialog decoration={peek} onClose={() => setPeek(null)} />}
          <DecorationPager page={tree.data.page} onPageChange={setPage} />

          {tree.data.full ? (
            // 가득 찬 트리는 버튼 대신 안내만 보여 준다 (D-03, F-TRE-09)
            <p className="rounded-xl bg-muted py-4 text-center font-medium">
              {strings.treeView.full}
            </p>
          ) : (
            <ActionButton asChild>
              <Link to="/t/$treeId/write" params={{ treeId }}>
                {strings.treeView.leaveMessage}
              </Link>
            </ActionButton>
          )}
        </>
      )}
    </PageLayout>
  )
}

/** 없는 트리 (오타, 탈퇴한 트리). US-03 E6 */
function TreeNotFound() {
  return (
    <PageLayout className="items-center justify-center gap-3 text-center">
      <NoIndex />
      <h1 className="text-xl">{strings.treeView.notFoundTitle}</h1>
      <p className="text-muted-foreground">{strings.treeView.notFoundDescription}</p>
      <ActionButton asChild className="mt-4">
        <Link to="/login">{strings.treeView.createMine}</Link>
      </ActionButton>
    </PageLayout>
  )
}
