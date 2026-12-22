import { useState } from 'react'

import { PokemonIdleDialog } from '@/components/pokemon/PokemonIdleDialog'
import { useIdleLine } from '@/hooks/useIdleLine'
import { PullScene } from './PullScene'
import { FittedTreeScene } from './FittedTreeScene'

/** 트리 옆 포켓몬을 누르면 장면 아래에 그 포켓몬의 대사를 보여 준다. */
export function CompanionTreeScene({
  defaultText,
  onPull,
  ...props
}: Parameters<typeof FittedTreeScene>[0] & { defaultText?: string; onPull?: () => void }) {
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
          }}
        />
      </PullScene>
      {!!props.companions?.length && (
        <PokemonIdleDialog name={selectedName} line={line} defaultText={defaultText} />
      )}
    </div>
  )
}
