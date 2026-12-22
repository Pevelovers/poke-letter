import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { configQuery, meQuery, reportUniteLetter, uniteTreeQuery } from '@/api/queries'
import { Countdown } from '@/components/common/Countdown'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { LockedLetterDialog } from '@/components/pokemon/LockedLetterDialog'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { ShareButton } from '@/components/tree/ShareButton'
import { UniteLetterDialog } from '@/components/unite/UniteLetterDialog'
import { STAMP_SLOTS } from '@/components/unite/stamp-slots'
import { UniteStamp } from '@/components/unite/UniteStamp'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { usePrefetchUnitePages } from '@/hooks/usePrefetchUnitePages'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'

/**
 * `/unite-tree` 유나이트 작별 트리 보기 (US-17). 트리는 하나이고 로그인 없이 누구나 본다.
 * 게임 배경 장면의 트리에 주력 포켓몬 얼굴 우표를 10개씩 달고, 아래에 대화상자를 둔다. 공개 전에는 닉네임과 우표만 보이고, 공개 후 누르면 편지를 연다
 */
export function UniteTreePage() {
  const [page, setPage] = useState(0)
  const [openLetter, setOpenLetter] = useState<{ letterId: number; nickname: string } | null>(null)
  const [showClosed, setShowClosed] = useState(false)
  const now = useNow(1000)
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...uniteTreeQuery(page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)
  // 신고는 로그인한 회원만 한다. 비로그인이면 401이라 로그인 안내로 이어진다 (POL-RPT-01)
  const me = useQuery(meQuery)
  const loggedIn = me.isSuccess
  const data = tree.data
  usePrefetchUnitePages(data?.page)
  const closed = data && (!data.acceptingLetters || now.getTime() >= Date.parse(data.closeAt))

  const stamps = data?.decorations.map((decoration) => ({
    key: decoration.letterId,
    node: (
      <UniteStamp
        decoration={decoration}
        onClick={() =>
          setOpenLetter({ letterId: decoration.letterId, nickname: decoration.nickname })
        }
      />
    ),
  }))

  return (
    <PageLayout
      className="gap-5"
      subtitle={strings.unite.headerSubtitle}
      // 포켓몬 트리처럼 들어올 때 배경을 트리 크기만큼 확대하고, 랜딩으로 돌아가면 줄어든다
      sceneZoom
      sceneBottomInset={SCENE_DIALOG_INSET}
      scene={
        <div className="flex flex-col gap-3">
          <FittedTreeScene
            ornaments={stamps ?? []}
            slots={STAMP_SLOTS}
            now={now}
            pager={data && { page: data.page, onPageChange: setPage }}
          />
          <TypingDialog
            as="p"
            className="relative z-40"
            text={
              showClosed
                ? strings.common.writingClosed
                : closed
                  ? strings.unite.memories
                  : strings.unite.description
            }
          />
        </div>
      }
    >
      {/* 화면 읽기용 제목. 눈에 보이는 제목은 두지 않는다 */}
      <h1 className="sr-only">{strings.unite.title}</h1>
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !data && <p className="py-20 text-center">{strings.common.networkError}</p>}
      {data && (
        <>
          {!closed ? (
            <div>
              <Countdown
                until={data.closeAt}
                caption={strings.unite.countdownCaption}
                label={strings.unite.countdownLabel}
              />
              <PixelActionButton asChild>
                <Link to="/unite-tree/write" data-track="write_entry_unite">
                  {strings.unite.write}
                </Link>
              </PixelActionButton>
            </div>
          ) : (
            <PixelActionButton onClick={() => setShowClosed(true)}>
              {strings.unite.write}
            </PixelActionButton>
          )}

          <ShareButton
            path="/unite-tree"
            title={strings.unite.shareTitle}
            targetType="unite"
            variant="secondary"
          />

          {!closed && data.decorations.length === 0 ? (
            <p className="text-center text-muted-foreground">{strings.unite.empty}</p>
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              {strings.unite.letterCount(data.letterCount)}
            </p>
          )}

          {openLetter &&
            (data.revealed ? (
              <UniteLetterDialog
                letterId={openLetter.letterId}
                loggedIn={loggedIn}
                onClose={() => setOpenLetter(null)}
              />
            ) : (
              <LockedLetterDialog
                nickname={openLetter.nickname}
                report={() => reportUniteLetter(openLetter.letterId)}
                loggedIn={loggedIn}
                returnTo="/unite-tree"
                onClose={() => setOpenLetter(null)}
              />
            ))}
        </>
      )}
    </PageLayout>
  )
}
