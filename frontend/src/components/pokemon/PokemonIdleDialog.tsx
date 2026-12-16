import { TypingDialog } from '@/components/common/TypingDialog'
import { strings } from '@/config/strings'

/**
 * 포켓몬 트리 장면 아래의 대화상자. 그 포켓몬의 행동을 알려 준다 (#289). 대사 번호(`line`)는 `useIdleLine`이 고른다.
 * 이름을 아직 모르면(불러오는 중) 빈 상자로 자리만 잡고, 알게 되면 글자를 쓰기 시작한다
 */
export function PokemonIdleDialog({ name, line }: { name?: string; line: number }) {
  return (
    <TypingDialog
      as="p"
      className="relative z-40"
      text={name ? strings.pokemonTree.idleLines[line](name) : ''}
    />
  )
}
