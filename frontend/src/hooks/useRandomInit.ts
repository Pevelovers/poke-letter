import { useEffect, useEffectEvent } from 'react'

import { pickRandom } from '@/lib/random'

/**
 * 작성 화면의 선택 칸(볼, 포켓몬)이 비어 있지 않게 한다. 목록을 받았는데 고른 것이 없거나
 * 목록에 없는 것이면 하나를 무작위로 골라 `onPick`에 넘긴다. 이미 고른 것은 바꾸지 않는다
 */
export function useRandomInit<T>(
  items: readonly T[] | undefined,
  selected: T | undefined,
  onPick: (item: T) => void,
) {
  const missing = items !== undefined && selected === undefined
  const pick = useEffectEvent(() => {
    const item = pickRandom(items ?? [])
    if (item !== undefined) onPick(item)
  })
  useEffect(() => {
    if (missing) pick()
  }, [missing])
}
