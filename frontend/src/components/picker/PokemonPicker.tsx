import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useMemo, useState } from 'react'

import { track } from '@/lib/analytics'
import { charactersQuery } from '@/api/queries'
import type { Character, PokemonType } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { ToggleChip } from '@/components/common/ToggleChip'
import { VirtualGrid } from '@/components/common/VirtualGrid'
import {
  PokemonConfirmDialog,
  type PokemonCandidate,
} from '@/components/message/PokemonConfirmDialog'
import { PixelSearchInput } from '@/components/common/PixelSearchInput'
import { spriteSize, typeIconUrl } from '@/config/assets'
import { strings } from '@/config/strings'
import { filterCharacters, indexCharacters, isEmptyFilter } from '@/lib/character-filter'
import { rollShiny } from '@/lib/random'

const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const TYPES = Object.keys(strings.pokemonTypes) as PokemonType[]

interface PokemonPickerProps {
  selectedId: number | null
  /** 확인 창에서 "예"를 누르면 부른다. shiny는 확인 창을 띄울 때 뽑은 결과다 */
  onSelect: (character: Character, shiny: boolean) => void
}

/**
 * 포켓몬 선택기 (F-CHR-01). 목록을 한 번 받아 FE에서 검색·필터한다.
 * 입력은 디바운싱하지 않고 useDeferredValue로 화면이 멈추지 않게 한다.
 */
export function PokemonPicker({ selectedId, onSelect }: PokemonPickerProps) {
  const { data, isError } = useQuery(charactersQuery)
  const [query, setQuery] = useState('')
  const [generations, setGenerations] = useState<number[]>([])
  const [types, setTypes] = useState<PokemonType[]>([])
  const deferredQuery = useDeferredValue(query)
  const [candidate, setCandidate] = useState<PokemonCandidate | null>(null)

  // 확인 창을 띄울 때마다 이로치를 새로 뽑는다 (POL-CHR-12)
  const openConfirm = (character: Character) => setCandidate({ character, shiny: rollShiny() })

  // 초성 문자열은 목록을 받을 때 한 번만 계산한다
  const indexed = useMemo(() => indexCharacters(data?.characters ?? []), [data])
  // 검색어도 필터도 없으면 아무것도 보여 주지 않는다
  const searching = !isEmptyFilter({ query: deferredQuery, generations, types })
  const results = useMemo(
    () =>
      searching ? filterCharacters(indexed, { query: deferredQuery, generations, types }) : [],
    [indexed, searching, deferredQuery, generations, types],
  )
  // 대체 팩이면 세대·타입이 없으므로 필터를 숨긴다
  const showFilters = data?.pack === 'pokemon'

  return (
    <div className="flex flex-col gap-3">
      <label className="sr-only" htmlFor="pokemon-search">
        {strings.picker.searchLabel}
      </label>
      <PixelSearchInput
        id="pokemon-search"
        value={query}
        onValueChange={setQuery}
        placeholder={strings.picker.searchPlaceholder}
        autoComplete="off"
        // 편지 form 안에 있으므로 Enter가 편지 보내기가 되지 않게 막는다
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
      />

      {showFilters && (
        <div className="flex flex-col gap-2">
          {/* 1~5세대 아래에 6~9세대를 두 줄로 놓는다 */}
          <div
            role="group"
            aria-label={strings.picker.generation}
            className="grid grid-cols-5 gap-1"
          >
            {GENERATIONS.map((generation) => (
              <ToggleChip
                key={generation}
                label={strings.picker.generationChip(generation)}
                pressed={generations.includes(generation)}
                onPressedChange={() => setGenerations((prev) => toggle(prev, generation))}
              />
            ))}
          </div>
          {/* 18종이라 넘기지 않고 9개씩 두 줄로 모두 보여 준다 */}
          <div role="group" aria-label={strings.picker.type} className="grid grid-cols-9 gap-1">
            {TYPES.map((type) => (
              <ToggleChip
                key={type}
                label={strings.pokemonTypes[type]}
                iconUrl={typeIconUrl(type)}
                pressed={types.includes(type)}
                onPressedChange={() => setTypes((prev) => toggle(prev, type))}
              />
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span aria-live="polite">{data && strings.picker.resultCount(results.length)}</span>
        {(generations.length > 0 || types.length > 0) && (
          <button
            type="button"
            className="underline"
            onClick={() => {
              setGenerations([])
              setTypes([])
            }}
          >
            {strings.picker.resetFilters}
          </button>
        )}
      </div>

      {isError && <p className="py-10 text-center">{strings.picker.loadError}</p>}
      {/* 결과가 없거나 적어도 두 줄 높이를 지켜, 검색 중에 화면이 들썩이지 않게 한다 */}
      <div className="min-h-62">
        {data && searching && results.length === 0 && (
          <p className="py-10 text-center text-muted-foreground">{strings.picker.empty}</p>
        )}
        {results.length > 0 && (
          <VirtualGrid
            items={results}
            columns={3}
            rowHeight={124}
            getKey={(character) => character.characterId}
            className="max-h-80"
            renderItem={(character) => (
              <PokemonCell
                character={character}
                selected={character.characterId === selectedId}
                onSelect={() => openConfirm(character)}
              />
            )}
          />
        )}
      </div>
      <PokemonConfirmDialog
        candidate={candidate}
        onCancel={() => setCandidate(null)}
        onConfirm={({ character, shiny }) => {
          setCandidate(null)
          onSelect(character, shiny)
        }}
      />
    </div>
  )
}

function PokemonCell({
  character,
  selected,
  onSelect,
}: {
  character: Character
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={() => {
        track('character_select', {
          target_type: 'friend',
          pokemon_dex_no: character.dexNo,
          pokemon_name: character.name,
        })
        onSelect()
      }}
      aria-pressed={selected}
      // 리전폼은 이름이 같으므로 이미지로 구분한다 (POL-CHR-06). 스크린리더용으로만 도감 번호를 붙인다
      aria-label={`${character.name} No.${character.dexNo}${character.form === 'base' ? '' : ` ${character.form}`}`}
      // 지금 고른 포켓몬도 따로 꾸미지 않는다. 선택 상태는 화면 읽기(aria-pressed)로만 알린다
      className="flex h-full w-full flex-col items-center justify-center"
    >
      {/* 고정 크기라 스크롤 중에 칸이 흔들리지 않는다 */}
      <PixelImage
        src={character.imageUrl}
        alt=""
        width={spriteSize.pokemon.width}
        height={spriteSize.pokemon.height}
        scale={1}
      />
      <span className="w-full truncate px-1 text-center font-game text-base">{character.name}</span>
    </button>
  )
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}
