import { useState } from 'react'

import { PokemonIdleDialog } from '@/components/pokemon/PokemonIdleDialog'
import { useIdleLine } from '@/hooks/useIdleLine'
import { FittedTreeScene } from './FittedTreeScene'

/** 트리 옆 포켓몬을 누르면 장면 아래에 그 포켓몬의 대사를 보여 준다. */
export function CompanionTreeScene(props: Parameters<typeof FittedTreeScene>[0]) {
  const [selectedKey, setSelectedKey] = useState<number | null>(null)
  const { line, nextLine } = useIdleLine()
  const selected = props.companions?.find((companion) => companion.key === selectedKey)

  return (
    <div className="flex flex-col gap-3">
      <FittedTreeScene
        {...props}
        onCompanionPress={(companion) => {
          setSelectedKey(companion.key)
          nextLine()
        }}
      />
      {!!props.companions?.length && <PokemonIdleDialog name={selected?.name} line={line} />}
    </div>
  )
}
