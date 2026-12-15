import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useDeferredValue, useMemo, useState } from 'react'

import { charactersQuery, pokemonTreesQuery } from '@/api/queries'
import type { Character } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { PageLayout } from '@/components/layout/PageLayout'
import { Input } from '@/components/ui/input'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { filterCharacters, indexCharacters } from '@/lib/character-filter'

/** 한 번에 그리는 결과 수. 넘으면 더 자세히 검색하라고 안내한다 */
const MAX_RESULTS = 60

/**
 * `/pokemon` 포켓몬 트리 찾기 (US-13). 캐릭터 목록을 한 번 받아 이름·초성·도감 번호로 찾고,
 * 트리 목록으로 "편지 N통 / 트리 없음"을 붙인다. 리전폼·이로치는 기본 종 트리 하나로 묶는다 (POL-PUB-01)
 */
export function PokemonTreeFindPage() {
  const characters = useQuery(charactersQuery)
  const trees = useQuery(pokemonTreesQuery)
  const [query, setQuery] = useState('')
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
      return filterCharacters(indexed, { query: deferredQuery, generations: [], types: [] })
    }
    // 검색 전에는 편지가 많은 트리부터 보여 준다
    const byDex = new Map(indexed.map(({ character }) => [character.dexNo, character]))
    return (trees.data?.trees ?? []).flatMap((tree) => byDex.get(tree.dexNo) ?? [])
  }, [indexed, searching, deferredQuery, trees.data])

  const loading = characters.isPending || trees.isPending
  const failed = characters.isError || trees.isError

  return (
    <PageLayout className="gap-4">
      <section className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl">{strings.pokemonTree.findTitle}</h1>
        <p className="text-sm text-muted-foreground">{strings.pokemonTree.findDescription}</p>
      </section>

      <label className="sr-only" htmlFor="pokemon-tree-search">
        {strings.pokemonTree.searchLabel}
      </label>
      <Input
        id="pokemon-tree-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={strings.pokemonTree.searchPlaceholder}
        autoComplete="off"
        className="h-11 rounded-xl bg-card text-base"
      />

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
            <ul className="flex flex-col gap-2">
              {results.slice(0, MAX_RESULTS).map((character) => (
                <PokemonTreeRow
                  key={character.dexNo}
                  character={character}
                  letterCount={counts.get(character.dexNo) ?? 0}
                />
              ))}
            </ul>
          )}
          {results.length > MAX_RESULTS && (
            <p className="text-center text-sm text-muted-foreground">
              {strings.pokemonTree.tooManyResults(MAX_RESULTS)}
            </p>
          )}
        </>
      )}
    </PageLayout>
  )
}

function PokemonTreeRow({ character, letterCount }: { character: Character; letterCount: number }) {
  return (
    <li>
      <Link
        to="/pokemon/$dexNo"
        params={{ dexNo: String(character.dexNo) }}
        className="flex items-center gap-3 rounded-xl bg-card px-3 py-2 transition-colors active:bg-muted"
      >
        {/* 포켓몬 이미지는 여백이 많은 96칸이라 가운데만 보이게 작은 칸에 넣는다 */}
        <span className="relative size-14 shrink-0 overflow-hidden">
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
        <span
          className={letterCount > 0 ? 'text-sm text-primary' : 'text-sm text-muted-foreground'}
        >
          {letterCount > 0
            ? strings.pokemonTree.letterCount(letterCount)
            : strings.pokemonTree.noTree}
        </span>
      </Link>
    </li>
  )
}
