import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useMemo, useState } from 'react'

import { scrollFog } from '@/lib/scroll-fog'
import { track } from '@/lib/analytics'
import { uniteCharactersQuery } from '@/api/queries'
import type { UniteCharacter } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { PixelSearchInput } from '@/components/common/PixelSearchInput'
import { strings } from '@/config/strings'
import { matchesName, normalizeQuery, toSearchableName } from '@/lib/hangul'

interface UnitePickerProps {
  selectedId: number | null
  onSelect: (character: UniteCharacter) => void
}

/**
 * 유나이트 주력 포켓몬 고르기 (F-UNI-03). 목록(약 80개)을 한 번 받아 이름·초성·도감 번호로 거른다.
 * 이로치도 확인 창도 없이 누르면 바로 고른다
 */
export function UnitePicker({ selectedId, onSelect }: UnitePickerProps) {
  const { data, isError, isPending } = useQuery(uniteCharactersQuery)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const indexed = useMemo(
    () =>
      (data?.characters ?? []).map((character) => ({
        character,
        searchable: toSearchableName(character.name),
      })),
    [data],
  )
  const results = useMemo(() => {
    const trimmed = deferredQuery.replace(/\s+/g, '')
    if (trimmed === '') return indexed.map(({ character }) => character)
    if (/^\d+$/.test(trimmed)) {
      return indexed.map(({ character }) => character).filter((c) => c.dexNo === Number(trimmed))
    }
    const normalized = normalizeQuery(trimmed)
    return indexed
      .filter(({ searchable }) => matchesName(searchable, normalized))
      .map(({ character }) => character)
  }, [indexed, deferredQuery])

  return (
    <div className="flex flex-col gap-3">
      <label className="sr-only" htmlFor="unite-search">
        {strings.unite.pickerSearchLabel}
      </label>
      <PixelSearchInput
        id="unite-search"
        value={query}
        onValueChange={setQuery}
        placeholder={strings.unite.pickerSearchPlaceholder}
        autoComplete="off"
        // 편지 form 안에 있으므로 Enter가 편지 보내기가 되지 않게 막는다
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
      />
      {isPending && <p className="py-10 text-center">{strings.common.loading}</p>}
      {isError && <p className="py-10 text-center">{strings.picker.loadError}</p>}
      <div className="min-h-62">
        {data && results.length === 0 && (
          <p className="py-10 text-center text-muted-foreground">{strings.unite.pickerEmpty}</p>
        )}
        <ul
          ref={scrollFog}
          className="scroll-fog grid max-h-80 grid-cols-3 content-start gap-2 overflow-y-auto [--fog-size:40px]"
        >
          {results.map((character) => (
            <li key={character.uniteCharacterId}>
              <button
                type="button"
                onClick={() => {
                  track('character_select', {
                    target_type: 'unite',
                    pokemon_dex_no: character.dexNo,
                    pokemon_name: character.name,
                  })
                  onSelect(character)
                }}
                aria-pressed={character.uniteCharacterId === selectedId}
                aria-label={`${character.name} No.${character.dexNo}`}
                className="flex h-[124px] w-full flex-col items-center justify-center"
              >
                <PixelImage
                  src={character.imageUrl}
                  alt=""
                  width={96}
                  height={96}
                  scale={1}
                  smooth
                  className="size-24 object-contain"
                />
                <span className="w-full truncate px-1 text-center font-game text-base">
                  {character.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
