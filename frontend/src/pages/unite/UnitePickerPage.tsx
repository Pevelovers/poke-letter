import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useMemo, useState } from 'react'

import { uniteCharactersQuery } from '@/api/queries'
import type { UniteCharacter } from '@/api/types'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { PixelSearchInput } from '@/components/common/PixelSearchInput'
import { PageLayout } from '@/components/layout/PageLayout'
import { strings } from '@/config/strings'
import { matchesName, normalizeQuery, toSearchableName } from '@/lib/hangul'
import { cn } from '@/lib/utils'

interface UnitePickerPageProps {
  selectedId: number | null
  onSelect: (character: UniteCharacter) => void
  onBack: () => void
}

/**
 * 유나이트 주력 포켓몬 고르기 (F-UNI-03). 목록(약 80개)을 한 번 받아 이름·초성·도감 번호로 거른다.
 * 이로치도 확인 창도 없이 누르면 바로 고른다
 */
export function UnitePickerPage({ selectedId, onSelect, onBack }: UnitePickerPageProps) {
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
    <PageLayout subtitle={strings.unite.headerSubtitle} className="gap-3">
      <h1 className="text-xl">{strings.unite.pickerTitle}</h1>
      <label className="sr-only" htmlFor="unite-search">
        {strings.unite.pickerSearchLabel}
      </label>
      <PixelSearchInput
        id="unite-search"
        value={query}
        onValueChange={setQuery}
        placeholder={strings.unite.pickerSearchPlaceholder}
        autoComplete="off"
      />
      {isPending && <p className="py-10 text-center">{strings.common.loading}</p>}
      {isError && <p className="py-10 text-center">{strings.picker.loadError}</p>}
      {data && results.length === 0 && (
        <p className="py-10 text-center text-muted-foreground">{strings.unite.pickerEmpty}</p>
      )}
      <ul className="grid grid-cols-3 gap-2">
        {results.map((character) => (
          <li key={character.uniteCharacterId}>
            <button
              type="button"
              onClick={() => onSelect(character)}
              aria-pressed={character.uniteCharacterId === selectedId}
              aria-label={`${character.name} No.${character.dexNo}`}
              className={cn(
                'flex h-[124px] w-full flex-col items-center justify-center rounded-xl border-2',
                character.uniteCharacterId === selectedId
                  ? 'border-primary bg-primary/5'
                  : 'border-transparent',
              )}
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
      {/* 목록이 길어 화면 아래에 붙여 둔다 */}
      <PixelButton
        border={pixelBorder.dialog}
        fill={pixelFill}
        className="sticky bottom-3 mt-auto shrink-0"
        onClick={onBack}
      >
        {strings.common.back}
      </PixelButton>
    </PageLayout>
  )
}
