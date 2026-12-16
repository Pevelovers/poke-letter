import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { configQuery, pokemonTreeQuery } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { SentLayout } from '@/components/message/SentLayout'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { pickRandom } from '@/lib/random'
import { toPublicDecoration } from '@/lib/public-letter-decoration'

interface PokemonSentPageProps {
  dexNo: number
  /** 보낸 사람(계정) 닉네임 */
  nickname?: string
  /** 보내기 전에 이미 답장이 예약돼 있었는지. 그러면 답장 안내를 다시 하지 않는다 */
  reserved?: boolean
}

/**
 * 포켓몬에게 보낸 뒤 (US-14). 포켓몬은 제자리에서 계속 뛰고, 누를 때마다 대사가 바뀐다.
 * 공개 후라면 답장이 내 트리에 도착했음을 알려 준다 (MR-05)
 */
export function PokemonSentPage({ dexNo, nickname, reserved = false }: PokemonSentPageProps) {
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const { data: tree } = useQuery(pokemonTreeQuery(dexNo, 0))
  const name = tree?.pokemon.name ?? ''
  // 누르기 전에는 보냈다는 대사다
  const [cheer, setCheer] = useState<number>()
  const cheerUp = () =>
    setCheer((last) =>
      pickRandom(strings.pokemonSent.cheerLines.map((_, i) => i).filter((i) => i !== last)),
    )
  const revealed = config ? now.getTime() >= Date.parse(config.revealAt) : false

  // 공개 전에는 답장이 온다는 것을 알리지 않는다 (서프라이즈). 공개 후에는 도착했다고 알려 준다
  const reply =
    revealed && !reserved && nickname && strings.pokemonSent.replyArrived(name, nickname)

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
      {reply && <p className="text-muted-foreground">{reply}</p>}

      <div className="flex w-full flex-col gap-2">
        <PixelActionButton asChild>
          <Link to="/pokemon/$dexNo" params={{ dexNo: String(dexNo) }} data-track="sent_view_tree">
            {strings.pokemonSent.backToTree(name)}
          </Link>
        </PixelActionButton>
        <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
          <Link to="/me" data-track="sent_view_mine">
            {strings.pokemonSent.viewMine}
          </Link>
        </PixelButton>
      </div>
    </SentLayout>
  )
}
