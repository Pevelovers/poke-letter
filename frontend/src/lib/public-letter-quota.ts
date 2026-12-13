import type { PokemonTreeResponse } from '@/api/types'
import { strings } from '@/config/strings'

import { formatResetHour } from './time'

/**
 * 포켓몬에게 지금 편지를 쓸 수 없는 이유. 쓸 수 있으면 null (POL-PUB-05, TD-27, #174).
 * 비로그인(`me` 없음)은 로그인으로 보내므로 여기서 막지 않는다
 */
export function writeBlockedReason(tree: PokemonTreeResponse): string | null {
  if (!tree.acceptingLetters) return strings.pokemonTree.lettersClosed
  const { me } = tree
  if (!me) return null
  const hour = formatResetHour(me.windowEndsAt)
  if (me.sentInWindow >= me.limit) return strings.pokemonTree.limitReached(hour)
  if (me.sentToThisPokemonInWindow) {
    return strings.pokemonTree.pokemonLimitReached(tree.pokemon.name, hour)
  }
  return null
}
