import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ApiError } from '@/api/client'
import { configQuery, pokemonTreeQuery, reportPublicLetter } from '@/api/queries'
import type { PokemonTreeResponse } from '@/api/types'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { NoIndex } from '@/components/common/NoIndex'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PageLayout } from '@/components/layout/PageLayout'
import { LockedLetterDialog } from '@/components/pokemon/LockedLetterDialog'
import { PublicLetterDialog } from '@/components/pokemon/PublicLetterDialog'
import { PokemonIdleDialog } from '@/components/pokemon/PokemonIdleDialog'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { ShareButton } from '@/components/tree/ShareButton'
import { LETTERS_CLOSE_AT } from '@/config/season'
import { strings } from '@/config/strings'
import { useIdleLine } from '@/hooks/useIdleLine'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'
import { toPublicDecoration } from '@/lib/public-letter-decoration'
import { writeBlockedReason } from '@/lib/public-letter-quota'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'
import { QuotaNotice } from '@/components/pokemon/QuotaNotice'

/**
 * `/pokemon/:dexNo` 포켓몬 공용 트리 보기 (US-16). 볼 장식을 최근 편지부터 10개씩 보여 주고,
 * 공개 후에는 장식을 눌러 편지를 연다. 한도에 도달하면 다시 보낼 수 있는 시각을 알려 준다 (TD-27)
 */
export function PokemonTreeViewPage({ dexNo }: { dexNo: number }) {
  const [page, setPage] = useState(0)
  const [openLetter, setOpenLetter] = useState<{ letterId: number; nickname: string } | null>(null)
  const now = useNow(1000)
  const [showClosed, setShowClosed] = useState(false)
  const { line, nextLine } = useIdleLine()
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...pokemonTreeQuery(dexNo, page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)

  if (tree.error instanceof ApiError && tree.error.status === 404) {
    return <PokemonNotFound />
  }

  const data = tree.data
  const decorations = data?.decorations.map(toPublicDecoration) ?? []

  return (
    <PageLayout
      // 불러오는 동안에는 부제를 비워 둔다 (기본 부제가 잠깐 보였다 바뀌지 않게)
      subtitle={data ? strings.pokemonTree.headerSubtitle(data.pokemon.name) : ''}
      className="gap-5"
      // 친구 트리처럼 게임 배경 장면에 트리를 넣고, 들어올 때 배경을 트리 크기만큼 확대한다 (#234, #260).
      // 그 포켓몬이 트리 바닥을 걸어 다닌다 (랜딩과 같다). 포켓몬 그림·디데이·편지 수는 두지 않는다.
      // 트리 아래에는 그 포켓몬의 행동을 알리는 대화상자를 둔다 (#289)
      // 불러오는 문구 대신 장면과 줌인을 먼저 보여 주고, 볼·포켓몬·대사는 받는 대로 채운다
      sceneZoom
      sceneBottomInset={SCENE_DIALOG_INSET}
      scene={
        <div className="flex flex-col gap-3">
          <FittedTreeScene
            decorations={decorations}
            now={now}
            pager={data && { page: data.page, onPageChange: setPage }}
            // 걷는 포켓몬을 누를 때마다 대사가 바뀐다
            walker={
              data && {
                imageUrl: data.pokemon.imageUrl,
                name: data.pokemon.name,
                onPress: () => {
                  setShowClosed(false)
                  nextLine()
                },
              }
            }
            // 공개 전에도 누르면 닉네임만 보고 신고할 수 있는 창이 열린다 (US-16 E3)
            onDecorationClick={(decoration) =>
              setOpenLetter({ letterId: decoration.messageId, nickname: decoration.nickname })
            }
          />
          <PokemonIdleDialog name={data?.pokemon.name} line={line} showClosed={showClosed} />
        </div>
      }
    >
      {tree.isError && !data && <p className="py-20 text-center">{strings.common.networkError}</p>}
      {data && (
        <>
          {/* 화면 읽기용 제목. 친구 트리처럼 눈에 보이는 제목은 두지 않는다 (#260) */}
          <h1 className="sr-only">{strings.pokemonTree.treeTitle(data.pokemon.name)}</h1>
          {data.decorations.some((letter) => letter.mine) && (
            <p className="text-center text-sm text-muted-foreground">
              {strings.pokemonTree.mineHint}
            </p>
          )}

          {openLetter &&
            (data.revealed ? (
              <PublicLetterDialog
                pokemon={data.pokemon}
                dexNo={dexNo}
                letterId={openLetter.letterId}
                mine={
                  data.decorations.find((letter) => letter.letterId === openLetter.letterId)?.mine
                }
                nickname={openLetter.nickname}
                locked={
                  data.decorations.find((letter) => letter.letterId === openLetter.letterId)?.locked
                }
                returnTo={`/pokemon/${dexNo}`}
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

      <div className="flex flex-col gap-2">
        {data &&
          (!data.acceptingLetters || now.getTime() >= LETTERS_CLOSE_AT ? (
            <PixelActionButton onClick={() => setShowClosed(true)}>
              {strings.pokemonTree.writeEntry(data.pokemon.name)}
            </PixelActionButton>
          ) : (
            <WriteEntry dexNo={dexNo} tree={data} />
          ))}
        {data && (
          <ShareButton
            // 다른 포켓몬으로 바뀌면 "복사했어요" 안내를 지운다
            key={dexNo}
            path={`/pokemon/${dexNo}`}
            title={strings.pokemonTree.shareTitle}
            targetType="pokemon"
            variant="secondary"
          />
        )}
        {/* 트리 찾기로 돌아간다. 공유 링크로 바로 들어와도 갈 곳이 있게 브라우저 기록 대신 주소로 간다 */}
        <PixelButton border={pixelBorder.dialog} fill={pixelFill} asChild>
          <Link to="/pokemon">{strings.common.back}</Link>
        </PixelButton>
      </div>
    </PageLayout>
  )
}

/**
 * "○○에게 편지 쓰기" 입구. 비로그인이면 쓰기 화면이 로그인으로 보낸다(US-14).
 */
function WriteEntry({ dexNo, tree }: { dexNo: number; tree: PokemonTreeResponse }) {
  const blockedReason = writeBlockedReason(tree)
  const name = tree.pokemon.name
  return (
    <div className="flex flex-col gap-2">
      {tree.me && blockedReason && (
        <QuotaNotice
          blockedReason={blockedReason}
          left={tree.me.limit - tree.me.sentInWindow}
          limit={tree.me.limit}
        />
      )}
      {!tree.me && (
        <p className="text-center text-sm text-muted-foreground">
          {strings.pokemonTree.loginToWrite}
        </p>
      )}
      {blockedReason ? (
        <PixelActionButton disabled>{strings.pokemonTree.writeEntry(name)}</PixelActionButton>
      ) : (
        <PixelActionButton asChild>
          <Link
            to="/pokemon/$dexNo/write"
            params={{ dexNo: String(dexNo) }}
            data-track="write_entry_pokemon"
          >
            {strings.pokemonTree.writeEntry(name)}
          </Link>
        </PixelActionButton>
      )}
    </div>
  )
}

/** 없는 도감 번호 (404 POKEMON_NOT_FOUND) */
function PokemonNotFound() {
  useTrackOnce('error_view', { error_code: 'POKEMON_NOT_FOUND' })
  return (
    <PageLayout className="items-center justify-center gap-3 text-center">
      <NoIndex />
      <h1 className="text-xl">{strings.pokemonTree.notFoundTitle}</h1>
      <p className="text-muted-foreground">{strings.pokemonTree.notFoundDescription}</p>
      <PixelActionButton asChild className="mt-4">
        <Link to="/pokemon">{strings.pokemonTree.backToFind}</Link>
      </PixelActionButton>
    </PageLayout>
  )
}
