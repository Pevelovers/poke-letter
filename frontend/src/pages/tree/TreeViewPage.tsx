import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ApiError } from '@/api/client'
import { configQuery, treeQuery } from '@/api/queries'
import type { Decoration } from '@/api/types'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { NoIndex } from '@/components/common/NoIndex'
import { PageLayout } from '@/components/layout/PageLayout'
import { Button } from '@/components/ui/button'
import { PokemonPeekDialog } from '@/components/tree/PokemonPeekDialog'
import { CompanionTreeScene } from '@/components/tree/CompanionTreeScene'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'
import { LETTERS_CLOSE_AT } from '@/config/season'
import { strings } from '@/config/strings'
import { pickCompanions } from '@/lib/companions'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'

/** `/t/:treeId` 공유 링크로 들어온 트리 보기 (US-03, F-TRE-03) */
export function TreeViewPage({ treeId }: { treeId: string }) {
  const [page, setPage] = useState(0)
  const [peek, setPeek] = useState<Decoration | null>(null)
  // 마감 뒤 "편지 남기기"를 누르면 장면 아래 대화상자에 마감 안내를 보여 준다 (F-OPS-10)
  const [showClosed, setShowClosed] = useState(false)
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...treeQuery(treeId, page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)
  useTrackOnce('error_view', { error_code: 'TREE_FULL' }, tree.data?.full === true)
  const companions = pickCompanions(treeId, tree.data?.companions, config?.characterPack)
  // 서버가 읽기 전용이라고 하거나 마감 시각이 지났으면 편지를 받지 않는다
  const closed =
    tree.data !== undefined &&
    (tree.data.acceptingLetters === false || now.getTime() >= LETTERS_CLOSE_AT)

  if (tree.error instanceof ApiError && tree.error.status === 404) {
    return <TreeNotFound />
  }

  return (
    <PageLayout
      className="gap-5"
      // 헤더 부제 자리에 누구의 트리인지 보여 준다. 불러오는 동안에는 비워 둔다
      subtitle={tree.data ? strings.common.treeSubtitle(tree.data.ownerNickname) : ''}
      headerRight={
        tree.data?.isOwner && (
          // 주인이 공유 링크로 들어와도 관리 화면으로 갈 수 있다 (US-04 E2)
          <Button variant="ghost" size="sm" asChild>
            <Link to="/me">{strings.treeView.manageMyTree}</Link>
          </Button>
        )
      }
      // 트리가 있으면 랜딩과 같은 높이의 장면에 트리를 넣고, 들어올 때 배경을 트리 크기만큼 확대한다 (#234).
      // 제목·디데이·장식 수는 두지 않고 화면 읽기용 제목만 남긴다
      {...(tree.data && {
        sceneZoom: true,
        // 장면 아래 대화상자가 늘 있어 그만큼 배경을 늘린다
        sceneBottomInset: SCENE_DIALOG_INSET,
        scene: (
          <CompanionTreeScene
            defaultText={strings.landing.headline}
            decorations={tree.data.decorations}
            // 트리 주인이 답장을 연 포켓몬이 트리 옆을 걷는다. 방문자도 본다 (POL-CMP-08·09)
            companions={companions}
            showClosed={showClosed}
            // 포켓몬을 누르면 마감 안내 대신 그 포켓몬의 대사를 보여 준다
            onCompanionPress={() => setShowClosed(false)}
            now={now}
            pager={tree.data.page && { page: tree.data.page, onPageChange: setPage }}
            // 공개 후 볼을 누르면 담긴 포켓몬을 보여 준다. 내용은 주인만 읽는다 (#72)
            onDecorationClick={tree.data.page && tree.data.revealed ? setPeek : undefined}
          />
        ),
      })}
    >
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !tree.data && (
        <p className="py-20 text-center">{strings.common.networkError}</p>
      )}
      {tree.data && (
        <>
          <h1 className="sr-only">{strings.common.treeTitle(tree.data.ownerNickname)}</h1>
          {tree.data.page && peek && (
            <PokemonPeekDialog decoration={peek} onClose={() => setPeek(null)} />
          )}

          {closed ? (
            // 마감 뒤에도 버튼은 그대로 두고, 누르면 지금은 보낼 수 없다고 알려 준다 (포켓몬 트리와 같다)
            <PixelActionButton onClick={() => setShowClosed(true)}>
              {strings.treeView.leaveMessage}
            </PixelActionButton>
          ) : tree.data.full ? (
            // 가득 찬 트리는 버튼 대신 안내만 보여 준다 (D-03, F-TRE-09)
            <p className="rounded-xl bg-muted py-4 text-center font-medium">
              {strings.treeView.full}
            </p>
          ) : (
            <PixelActionButton asChild>
              <Link to="/t/$treeId/write" params={{ treeId }} data-track="write_entry_friend">
                {strings.treeView.leaveMessage}
              </Link>
            </PixelActionButton>
          )}
          {/* 공유 링크로 들어오면 앞 화면이 없어, 방문 기록 대신 랜딩 주소로 간다. gap-5보다 좁게 붙인다 */}
          <PixelButton
            asChild
            border={pixelBorder.dialog}
            fill={pixelFill}
            className="-mt-3 shrink-0"
          >
            <Link to="/">{strings.treeView.home}</Link>
          </PixelButton>
        </>
      )}
    </PageLayout>
  )
}

/** 없는 트리 (오타, 탈퇴한 트리). US-03 E6 */
function TreeNotFound() {
  useTrackOnce('error_view', { error_code: 'TREE_NOT_FOUND' })
  return (
    <PageLayout className="items-center justify-center gap-3 text-center">
      <NoIndex />
      <h1 className="text-xl">{strings.treeView.notFoundTitle}</h1>
      <p className="text-muted-foreground">{strings.treeView.notFoundDescription}</p>
      <PixelActionButton asChild className="mt-4">
        <Link to="/login">{strings.treeView.createMine}</Link>
      </PixelActionButton>
    </PageLayout>
  )
}
