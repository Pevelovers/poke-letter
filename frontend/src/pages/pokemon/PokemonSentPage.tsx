import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { pokemonTreeQuery } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { SentLayout } from '@/components/message/SentLayout'
import { ShareButton } from '@/components/tree/ShareButton'
import { strings } from '@/config/strings'
import { pickRandom } from '@/lib/random'
import { toPublicDecoration } from '@/lib/public-letter-decoration'

interface PokemonSentPageProps {
  dexNo: number
}

/**
 * 포켓몬에게 보낸 뒤 (US-14). 포켓몬은 제자리에서 계속 뛰고, 누를 때마다 대사가 바뀐다.
 */
export function PokemonSentPage({ dexNo }: PokemonSentPageProps) {
  const { data: tree } = useQuery(pokemonTreeQuery(dexNo, 0))
  const name = tree?.pokemon.name ?? ''
  // 누르기 전에는 보냈다는 대사다
  const [cheer, setCheer] = useState<number>()
  const cheerUp = () =>
    setCheer((last) =>
      pickRandom(strings.pokemonSent.cheerLines.map((_, i) => i).filter((i) => i !== last)),
    )
  return (
    <SentLayout
      subtitle={tree ? strings.pokemonTree.headerSubtitle(name) : ''}
      dialog={
        !tree
          ? ''
          : cheer === undefined
            ? strings.pokemonSent.dialog(name)
            : strings.pokemonSent.cheerLines[cheer](name)
      }
      tree={{
        decorations: tree?.decorations.map(toPublicDecoration),
        walker: tree && {
          imageUrl: tree.pokemon.imageUrl,
          name,
          onPress: cheerUp,
          jumpInPlace: true,
        },
      }}
    >
      <h1 className="sr-only">{strings.pokemonSent.done(name)}</h1>
      <div className="flex w-full flex-col gap-2">
        <PixelActionButton asChild>
          <Link to="/pokemon/$dexNo" params={{ dexNo: String(dexNo) }} data-track="sent_view_tree">
            {strings.pokemonSent.backToTree(name)}
          </Link>
        </PixelActionButton>
        <ShareButton
          path={`/pokemon/${dexNo}`}
          title={strings.pokemonTree.shareTitle}
          targetType="pokemon"
          variant="secondary"
        />
      </div>
    </SentLayout>
  )
}
