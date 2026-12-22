import { TypingDialog } from '@/components/common/TypingDialog'
import { strings } from '@/config/strings'

/**
 * 포켓몬 트리 장면 아래의 대화상자. 그 포켓몬의 행동을 알려 준다 (#289). 대사 번호(`line`)는 `useIdleLine`이 고른다.
 * 포켓몬을 선택하기 전에는 지정된 기본 문구를 표시한다
 */
export function PokemonIdleDialog({
  name,
  line,
  showClosed,
  defaultText = '',
}: {
  name?: string
  line: number
  showClosed?: boolean
  defaultText?: string
}) {
  return (
    <TypingDialog
      as="p"
      className="relative z-40"
      text={
        showClosed
          ? strings.common.writingClosed
          : name
            ? strings.pokemonTree.idleLines[line](name)
            : defaultText
      }
    />
  )
}
