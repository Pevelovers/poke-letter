import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { ballsQuery, charactersQuery } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { RandomIconButton } from '@/components/message/RandomButton'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import type { MessageDraft } from '@/stores/messageDraft'

interface SelectionSummaryProps {
  treeId: string
  draft: MessageDraft
  /** 포켓몬 칸의 랜덤 버튼을 눌렀을 때 */
  onRandomPokemon: () => void
  /** 볼 칸의 랜덤 버튼을 눌렀을 때 */
  onRandomBall: () => void
}

/**
 * 작성 화면에서 고른 포켓몬과 볼을 가로로 나란히 보여 준다. 칸을 누르면 각 선택기로 가고,
 * 칸 모서리의 주사위 버튼(아이콘만)은 랜덤으로 고른다
 */
export function SelectionSummary({
  treeId,
  draft,
  onRandomPokemon,
  onRandomBall,
}: SelectionSummaryProps) {
  const { data: characters } = useQuery(charactersQuery)
  const { data: balls } = useQuery(ballsQuery)
  const character = characters?.characters.find((item) => item.characterId === draft.characterId)
  const ball = balls?.balls.find((item) => item.ballId === draft.ballId)

  return (
    <div className="grid grid-cols-2 gap-2">
      <SelectionCard
        to="/t/$treeId/write/pokemon"
        treeId={treeId}
        label={strings.write.pokemon}
        value={
          character
            ? `${character.name}${draft.shiny ? ` · ${strings.picker.shinyBadge}` : ''}`
            : strings.write.choosePokemon
        }
        image={
          character && (
            <Sparkle active={draft.shiny}>
              <PixelImage
                src={draft.shiny ? character.shinyImageUrl : character.imageUrl}
                alt=""
                width={spriteSize.pokemon.width}
                height={spriteSize.pokemon.height}
                scale={1}
                className="-my-4"
              />
            </Sparkle>
          )
        }
        random={
          <RandomIconButton
            ariaLabel={strings.random.pokemonLabel}
            disabled={!characters}
            onClick={onRandomPokemon}
          />
        }
      />
      <SelectionCard
        to="/t/$treeId/write/ball"
        treeId={treeId}
        label={strings.write.ball}
        value={ball?.name ?? ''}
        image={
          ball && (
            <PixelImage
              src={ball.imageUrl}
              alt=""
              width={spriteSize.ball.width}
              height={spriteSize.ball.height}
              scale={2}
            />
          )
        }
        random={
          <RandomIconButton
            ariaLabel={strings.random.ballLabel}
            disabled={!balls}
            onClick={onRandomBall}
          />
        }
      />
    </div>
  )
}

function SelectionCard({
  to,
  treeId,
  label,
  value,
  image,
  random,
}: {
  to: '/t/$treeId/write/pokemon' | '/t/$treeId/write/ball'
  treeId: string
  label: string
  value: string
  image: ReactNode
  random: ReactNode
}) {
  return (
    <div className="relative h-[92px] rounded-xl border border-border bg-card">
      <Link
        to={to}
        params={{ treeId }}
        className="flex h-full flex-col justify-between rounded-xl px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="pr-10 text-xs text-muted-foreground">{label}</span>
        {/* 그림과 이름을 한 줄로 */}
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex size-14 shrink-0 items-center justify-center">{image}</span>
          <span className="min-w-0 flex-1 truncate font-game text-base">{value}</span>
        </span>
      </Link>
      {/* 링크 안에 버튼을 넣을 수 없어 링크 위 모서리에 겹쳐 둔다 */}
      <div className="absolute top-1.5 right-1.5">{random}</div>
    </div>
  )
}
