import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { configQuery, pokemonTreeQuery } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { PageLayout } from '@/components/layout/PageLayout'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'

interface PokemonSentPageProps {
  dexNo: number
  /** 보낸 사람(계정) 닉네임 */
  nickname?: string
  /** 보내기 전에 이미 답장이 예약돼 있었는지 (US-14 E3) */
  reserved?: boolean
}

/** 포켓몬에게 보낸 뒤 (US-14). 답장이 언제 어디로 오는지 알려 준다 (MR-05) */
export function PokemonSentPage({ dexNo, nickname, reserved = false }: PokemonSentPageProps) {
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const { data: tree } = useQuery(pokemonTreeQuery(dexNo, 0))
  const name = tree?.pokemon.name ?? ''
  const revealed = config ? now.getTime() >= Date.parse(config.revealAt) : false

  const reply = reserved
    ? strings.pokemonSent.replyAlreadyReserved(name)
    : nickname &&
      (revealed
        ? strings.pokemonSent.replyArrived(name, nickname)
        : strings.pokemonSent.replyComing(name, nickname))

  return (
    <PageLayout className="items-center justify-center gap-4 text-center">
      {tree && (
        <span className="relative size-24 overflow-hidden">
          <PixelImage
            src={tree.pokemon.imageUrl}
            alt=""
            width={spriteSize.pokemon.width}
            height={spriteSize.pokemon.height}
            scale={1}
            smooth
            className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 animate-bounce"
          />
        </span>
      )}
      <h1 className="text-xl">{strings.pokemonSent.done(name)}</h1>
      {reply && <p className="text-muted-foreground">{reply}</p>}

      <div className="mt-6 flex w-full flex-col gap-2">
        <PixelActionButton asChild>
          <Link to="/pokemon/$dexNo" params={{ dexNo: String(dexNo) }}>
            {strings.pokemonSent.backToTree(name)}
          </Link>
        </PixelActionButton>
        <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
          <Link to="/me">{strings.pokemonSent.viewMine}</Link>
        </PixelButton>
      </div>
    </PageLayout>
  )
}
