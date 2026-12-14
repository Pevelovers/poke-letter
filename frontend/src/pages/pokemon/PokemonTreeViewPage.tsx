import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'

import { ApiError } from '@/api/client'
import { configQuery, pokemonTreeQuery, reportPublicLetter } from '@/api/queries'
import type { Decoration, PokemonTreeResponse, PublicLetterDecoration } from '@/api/types'
import { ActionButton } from '@/components/common/ActionButton'
import { NoIndex } from '@/components/common/NoIndex'
import { PixelImage } from '@/components/common/PixelImage'
import { RevealBadge } from '@/components/common/RevealBadge'
import { PageLayout } from '@/components/layout/PageLayout'
import { LockedLetterDialog } from '@/components/pokemon/LockedLetterDialog'
import { PublicLetterDialog } from '@/components/pokemon/PublicLetterDialog'
import { DecorationPager } from '@/components/tree/DecorationPager'
import { TreeScene } from '@/components/tree/TreeScene'
import { Button } from '@/components/ui/button'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'
import { writeBlockedReason } from '@/lib/public-letter-quota'
import { QuotaNotice } from '@/components/pokemon/QuotaNotice'

/** 공용 편지 장식을 트리 장면이 그리는 장식 모양으로 바꾼다. 공용 트리에는 이로치·포켓몬이 없다 */
function toDecoration(letter: PublicLetterDecoration): Decoration {
  return {
    messageId: letter.letterId,
    nickname: letter.nickname,
    ball: letter.ball,
    shiny: false,
    character: null,
    createdAt: letter.createdAt,
    mine: letter.mine,
  }
}

/**
 * `/pokemon/:dexNo` 포켓몬 공용 트리 보기 (US-16). 볼 장식을 최근 편지부터 10개씩 보여 주고,
 * 공개 후에는 장식을 눌러 편지를 연다. 쓰기 전에 남은 횟수를 알려 주고 못 보내면 버튼을 막는다 (TD-27)
 */
export function PokemonTreeViewPage({ dexNo }: { dexNo: number }) {
  const [page, setPage] = useState(0)
  const [openLetter, setOpenLetter] = useState<{ letterId: number; nickname: string } | null>(null)
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...pokemonTreeQuery(dexNo, page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)

  if (tree.error instanceof ApiError && tree.error.status === 404) {
    return <PokemonNotFound />
  }

  const data = tree.data
  const decorations = data?.decorations.map(toDecoration) ?? []

  return (
    <PageLayout headerLeft={<BackLink />} className="gap-5">
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !data && <p className="py-20 text-center">{strings.common.networkError}</p>}
      {data && (
        <>
          <section className="flex flex-col items-center gap-1 text-center">
            <span className="relative -my-2 size-20 overflow-hidden">
              <PixelImage
                src={data.pokemon.imageUrl}
                alt=""
                width={spriteSize.pokemon.width}
                height={spriteSize.pokemon.height}
                scale={1}
                smooth
                className="absolute top-1/2 left-1/2 max-w-none -translate-1/2"
              />
            </span>
            <h1 className="text-2xl">{strings.pokemonTree.treeTitle(data.pokemon.name)}</h1>
            {config && (
              <RevealBadge revealAt={config.revealAt} revealed={data.revealed} now={now} />
            )}
            <p className="text-sm text-muted-foreground">
              {strings.pokemonTree.letterCount(data.letterCount)}
            </p>
          </section>

          <div className="relative">
            <TreeScene
              decorations={decorations}
              now={now}
              // 공개 전에도 누르면 닉네임만 보고 신고할 수 있는 창이 열린다 (US-16 E3)
              onDecorationClick={(decoration) =>
                setOpenLetter({ letterId: decoration.messageId, nickname: decoration.nickname })
              }
            />
          </div>

          {data.letterCount === 0 ? (
            <p className="text-center whitespace-pre-line text-muted-foreground">
              {strings.pokemonTree.emptyTree(data.pokemon.name)}
            </p>
          ) : (
            <>
              {data.decorations.some((letter) => letter.mine) && (
                <p className="text-center text-sm text-muted-foreground">
                  {strings.pokemonTree.mineHint}
                </p>
              )}
              <DecorationPager page={data.page} onPageChange={setPage} />
            </>
          )}

          <WriteEntry dexNo={dexNo} tree={data} />

          {openLetter &&
            (data.revealed ? (
              <PublicLetterDialog
                dexNo={dexNo}
                letterId={openLetter.letterId}
                loggedIn={data.me !== undefined}
                onClose={() => setOpenLetter(null)}
              />
            ) : (
              <LockedLetterDialog
                nickname={openLetter.nickname}
                report={() => reportPublicLetter(openLetter.letterId)}
                loggedIn={data.me !== undefined}
                returnTo={`/pokemon/${dexNo}`}
                onClose={() => setOpenLetter(null)}
              />
            ))}
        </>
      )}
    </PageLayout>
  )
}

/**
 * "○○에게 편지 쓰기" 입구. 비로그인이면 쓰기 화면이 로그인으로 보낸다(US-14).
 * 로그인했으면 남은 횟수와 답장 예약을 보여 주고, 못 보내면 버튼 대신 이유를 보여 준다
 */
function WriteEntry({ dexNo, tree }: { dexNo: number; tree: PokemonTreeResponse }) {
  const blockedReason = writeBlockedReason(tree)
  const name = tree.pokemon.name
  return (
    <div className="flex flex-col gap-2">
      {tree.me ? (
        <QuotaNotice
          blockedReason={blockedReason}
          left={tree.me.limit - tree.me.sentInWindow}
          limit={tree.me.limit}
          replyReserved={tree.me.replyReserved ? name : null}
        />
      ) : (
        blockedReason === null && (
          <p className="text-center text-sm text-muted-foreground">
            {strings.pokemonTree.loginToWrite}
          </p>
        )
      )}
      {blockedReason === null || !tree.me ? (
        tree.acceptingLetters && (
          <ActionButton asChild>
            <Link to="/pokemon/$dexNo/write" params={{ dexNo: String(dexNo) }}>
              {strings.pokemonTree.writeEntry(name)}
            </Link>
          </ActionButton>
        )
      ) : (
        <ActionButton disabled>{strings.pokemonTree.writeEntry(name)}</ActionButton>
      )}
      {!tree.me && !tree.acceptingLetters && (
        <p role="status" className="text-center text-sm font-medium text-destructive">
          {strings.pokemonTree.lettersClosed}
        </p>
      )}
    </div>
  )
}

/** 트리 찾기로 돌아가기. 공유 링크로 바로 들어와도 갈 곳이 있게 브라우저 기록 대신 주소로 간다 */
function BackLink() {
  return (
    <Button variant="ghost" size="sm" asChild>
      <Link to="/pokemon">
        <ChevronLeft aria-hidden />
        {strings.pokemonTree.backToFind}
      </Link>
    </Button>
  )
}

/** 없는 도감 번호 (404 POKEMON_NOT_FOUND) */
function PokemonNotFound() {
  return (
    <PageLayout className="items-center justify-center gap-3 text-center">
      <NoIndex />
      <h1 className="text-xl">{strings.pokemonTree.notFoundTitle}</h1>
      <p className="text-muted-foreground">{strings.pokemonTree.notFoundDescription}</p>
      <ActionButton asChild className="mt-4">
        <Link to="/pokemon">{strings.pokemonTree.backToFind}</Link>
      </ActionButton>
    </PageLayout>
  )
}
