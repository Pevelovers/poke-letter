import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { ballsQuery, charactersQuery } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { RandomIconButton } from '@/components/message/RandomButton'
import { SelectionCard } from '@/components/message/SelectionCard'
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
        link={(props) => <Link to="/t/$treeId/write/pokemon" params={{ treeId }} {...props} />}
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
        link={(props) => <Link to="/t/$treeId/write/ball" params={{ treeId }} {...props} />}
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
