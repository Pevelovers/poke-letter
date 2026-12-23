import { useState } from 'react'

import { PokemonIdleDialog } from '@/components/pokemon/PokemonIdleDialog'
import { useIdleLine } from '@/hooks/useIdleLine'
import { PullScene } from './PullScene'
import { FittedTreeScene } from './FittedTreeScene'

/**
 * 장면 아래에 대화상자를 늘 둔다. 처음에는 `defaultText`를, 트리 옆 포켓몬을 누르면 그 포켓몬의 대사를 보여 준다.
 * `showClosed`면 같은 대화상자에 편지 마감 안내를 보여 준다 (F-OPS-10)
 */
export function CompanionTreeScene({
  defaultText,
  onPull,
  showClosed,
  ...props
}: Parameters<typeof FittedTreeScene>[0] & {
  defaultText?: string
  onPull?: () => void
  showClosed?: boolean
}) {
  const [selectedName, setSelectedName] = useState<string>()
  const { line, nextLine } = useIdleLine()

  return (
    <div className="flex flex-col gap-3">
      <PullScene onPull={onPull}>
        <FittedTreeScene
          {...props}
          onCompanionPress={(companion) => {
            setSelectedName(companion.name)
            nextLine()
            props.onCompanionPress?.(companion)
          }}
        />
      </PullScene>
      <PokemonIdleDialog
        name={selectedName}
        line={line}
        defaultText={defaultText}
        showClosed={showClosed}
      />
    </div>
  )
}
