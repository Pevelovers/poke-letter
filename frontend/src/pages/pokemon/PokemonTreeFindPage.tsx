import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { ReactNode } from 'react'
import { scrollFog } from '@/lib/scroll-fog'
import { track } from '@/lib/analytics'
import { charactersQuery, pokemonTreesQuery, popularTreesQuery } from '@/api/queries'
import type { Character } from '@/api/types'
import { PixelButton } from '@/components/common/PixelButton'
import { PixelImage } from '@/components/common/PixelImage'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { pixelFrameStyle } from '@/components/common/pixel-frame'
import { TypingDialog } from '@/components/common/TypingDialog'
import { PixelSearchInput } from '@/components/common/PixelSearchInput'
import { PageLayout } from '@/components/layout/PageLayout'
import { SceneTreeIntro } from '@/components/layout/SceneTreeIntro'
import { TreeScene } from '@/components/tree/TreeScene'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { filterCharacters, indexCharacters } from '@/lib/character-filter'
import { wasSceneZoomed } from '@/lib/scene-zoom-memory'
import { LANDING_TREE_ANCHOR, LANDING_TREE_SCALE } from '@/lib/tree-geometry'

/** 한 번에 그리는 결과 수. 넘으면 더 자세히 검색하라고 안내한다 */
const MAX_RESULTS = 60

/**
 * `/pokemon` 포켓몬 트리 찾기 (US-13). 캐릭터 목록을 한 번 받아 이름·초성·도감 번호로 찾고,
 * 트리 목록으로 "편지 N통"을 붙인다(편지가 없으면 비워 둔다). 리전폼·이로치는 기본 종 트리 하나로 묶는다 (POL-PUB-01).
 * 검색 전에는 인기 포켓몬(랜딩과 같은 기준, 1·1·2·3위 방식 3위까지, 많아야 5개)만 보여 준다 (POL-PUB-13, #271)
 */
export function PokemonTreeFindPage() {
  const now = useNow()
  // 포켓몬 트리에서 돌아왔으면 확대된 배경에서 줄어들며 들어온다 (랜딩과 같다)
  const [zoomOut] = useState(wasSceneZoomed)
  const characters = useQuery(charactersQuery)
  const trees = useQuery(pokemonTreesQuery)
  const popular = useQuery(popularTreesQuery)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLDivElement>(null)
  // 확인을 누르면 게임 장면을 지나 검색 칸이 화면 맨 위에 오도록 내려, 검색 결과가 잘 보이게 한다.
  // 모바일 키패드가 내려가며 화면 높이가 바뀌므로 조금 기다렸다가 내린다
  const showResults = () => {
    window.setTimeout(() => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      searchRef.current?.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }, 100)
  }
  const deferredQuery = useDeferredValue(query)

  // 기본 폼만 남겨 종마다 하나씩 보여 준다
  const indexed = useMemo(
    () =>
      indexCharacters((characters.data?.characters ?? []).filter((item) => item.form === 'base')),
    [characters.data],
  )
  const counts = useMemo(
    () => new Map(trees.data?.trees.map((tree) => [tree.dexNo, tree.letterCount])),
    [trees.data],
  )
  const searching = deferredQuery.trim() !== ''
  const results = useMemo(() => {
    if (searching) {
      return filterCharacters(indexed, { query: deferredQuery, generations: [], types: [] }).map(
        (character) => ({ character, letterCount: counts.get(character.dexNo) ?? 0 }),
      )
    }
    // 검색 전에는 인기 포켓몬만 보여 준다. 편지 수는 응답의 누적 편지 수다
    const byDex = new Map(indexed.map(({ character }) => [character.dexNo, character]))
    return (popular.data?.trees ?? []).flatMap((tree) => {
      const character = byDex.get(tree.dexNo)
      return character ? [{ character, letterCount: tree.letterCount }] : []
    })
  }, [indexed, searching, deferredQuery, counts, popular.data])

  const loading = characters.isPending || trees.isPending || popular.isPending
  const failed = characters.isError || trees.isError || popular.isError

  return (
    <PageLayout
      className="gap-4"
      sceneZoomOut={zoomOut}
      // 랜딩과 같은 게임 장면: 트리 아래에 대화상자("누구에게 보낼까?")를 두고, 검색과 목록은 장면 아래 배경 밖에 둔다
      scene={
        <div className="flex flex-col gap-3">
          <SceneTreeIntro>
            <TreeScene
              decorations={[]}
              now={now}
              treeScale={LANDING_TREE_SCALE}
              treeAnchor={LANDING_TREE_ANCHOR}
            />
          </SceneTreeIntro>
          <TypingDialog className="relative z-40" text={strings.landing.askRecipient} />
        </div>
      }
    >
      <label className="sr-only" htmlFor="pokemon-tree-search">
        {strings.pokemonTree.searchLabel}
      </label>
      <div ref={searchRef} className="scroll-mt-2">
        <PixelSearchInput
          id="pokemon-tree-search"
          value={query}
          onValueChange={setQuery}
          onConfirm={showResults}
          placeholder={strings.pokemonTree.searchPlaceholder}
          autoComplete="off"
        />
      </div>

      {loading && <p className="py-10 text-center">{strings.common.loading}</p>}
      {failed && <p className="py-10 text-center">{strings.common.networkError}</p>}
      {!loading && !failed && (
        <>
          {!searching && results.length > 0 && (
            <h2 className="text-lg">{strings.pokemonTree.popular}</h2>
          )}
          {results.length === 0 ? (
            // 검색 결과가 없을 때만 안내한다. 트리가 하나도 없을 때(검색 전)는 아무 문구도 두지 않는다 (#204)
            searching && (
              <p className="py-10 text-center whitespace-pre-line text-muted-foreground">
                {strings.pokemonTree.noResults}
              </p>
            )
          ) : (
            <ResultList key={deferredQuery} searching={searching}>
              {results.slice(0, MAX_RESULTS).map(({ character, letterCount }) => (
                <PokemonTreeRow
                  key={character.dexNo}
                  character={character}
                  letterCount={letterCount}
                  source={searching ? 'search' : 'popular'}
                />
              ))}
            </ResultList>
          )}
          {results.length > MAX_RESULTS && (
            <p className="text-center text-sm text-muted-foreground">
              {strings.pokemonTree.tooManyResults(MAX_RESULTS)}
            </p>
          )}
        </>
      )}

      {/* 랜딩의 "누구에게 보낼까?" 단계로 돌아간다. 브라우저 기록을 따라가면 방금 보던 트리로 갈 수 있어 주소로 간다 */}
      <PixelButton border={pixelBorder.dialog} fill={pixelFill} asChild>
        <Link
          to="/"
          data-track="find_back"
          search={{ step: 'send' }}
          state={{ backToParent: true }}
        >
          {strings.common.back}
        </Link>
      </PixelButton>
    </PageLayout>
  )
}

function ResultList({ searching, children }: { searching: boolean; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null)
  const offset = useRef(0)
  const [expanded, setExpanded] = useState(false)
  const [overflow, setOverflow] = useState(false)
  const collapsed = searching && !expanded

  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    if (collapsed) return scrollFog(element, setOverflow)
    if (expanded) {
      // 목록 안에서 보던 위치만큼 페이지를 내려 같은 항목을 제자리에 둔다.
      element.focus({ preventScroll: true })
      if (offset.current) window.scrollBy({ top: offset.current, behavior: 'instant' })
    }
  }, [collapsed, expanded])

  return (
    <>
      <ul
        ref={list}
        aria-label={searching ? strings.pokemonTree.searchLabel : strings.pokemonTree.popular}
        tabIndex={expanded ? -1 : undefined}
        className={
          collapsed
            ? 'scroll-fog flex max-h-[40svh] flex-col gap-2 overflow-y-auto overscroll-contain [--fog-size:40px]'
            : 'flex flex-col gap-2'
        }
      >
        {children}
      </ul>
      {collapsed && overflow && (
        <PixelButton
          border={pixelBorder.green}
          data-track="find_show_all"
          onClick={() => {
            offset.current = list.current?.scrollTop ?? 0
            setExpanded(true)
          }}
        >
          {strings.pokemonTree.showAll}
        </PixelButton>
      )}
    </>
  )
}

/** 검색 결과 칸 바탕색. 도트 입력 칸과 같은 흰색이다 */
const ROW_FILL = '#FFFFFF'

function PokemonTreeRow({
  character,
  letterCount,
  source,
}: {
  character: Character
  letterCount: number
  source: 'popular' | 'search'
}) {
  return (
    <li>
      <Link
        to="/pokemon/$dexNo"
        params={{ dexNo: String(character.dexNo) }}
        onClick={() =>
          track('pokemon_tree_select', {
            pokemon_dex_no: character.dexNo,
            pokemon_name: character.name,
            source,
          })
        }
        // 도트 입력 칸과 같은 도트 테두리(#5F6868)의 칸. clip-path가 그림자를 자르므로 누름은 밝기로 보인다
        className="flex items-center gap-3 px-4 py-3 text-[#484848] outline-none focus-visible:brightness-95 active:brightness-95"
        style={pixelFrameStyle(pixelBorder.input, ROW_FILL)}
      >
        {/* 포켓몬 이미지는 여백이 많은 96칸이라 가운데만 보이게 작은 칸에 넣는다. 둥근 모서리 없는 정사각형에 1px 테두리 */}
        <span className="relative size-14 shrink-0 overflow-hidden rounded-none border border-[#5F6868] bg-white">
          <PixelImage
            src={character.imageUrl}
            alt=""
            width={spriteSize.pokemon.width}
            height={spriteSize.pokemon.height}
            scale={1}
            smooth
            className="absolute top-1/2 left-1/2 max-w-none -translate-1/2"
          />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="text-lg">{character.name}</span>
          <span className="text-xs text-muted-foreground">No.{character.dexNo}</span>
        </span>
        {/* 편지가 없는 포켓몬은 아무것도 적지 않는다 ("트리 없음" 삭제) */}
        {letterCount > 0 && (
          <span className="text-sm text-primary">
            {strings.pokemonTree.letterCount(letterCount)}
          </span>
        )}
      </Link>
    </li>
  )
}
