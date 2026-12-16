import { useEffect, useState } from 'react'

import { strings } from '@/config/strings'

/** 마지막으로 보여 준 대사 번호. 새로고침했을 때 같은 대사가 또 나오지 않게 한다 */
const LAST_LINE_KEY = 'pokeletter:last-idle-line'

/** `last`를 뺀 나머지에서 무작위로 고른다 */
function pickLine(last: number): number {
  const count = strings.pokemonTree.idleLines.length
  const candidates = Array.from({ length: count }, (_, index) => index).filter(
    (index) => index !== last,
  )
  return candidates[Math.floor(Math.random() * candidates.length)]
}

function storedLine(): number {
  const stored = sessionStorage.getItem(LAST_LINE_KEY)
  return stored === null ? -1 : Number(stored)
}

/**
 * 포켓몬 트리 대화상자의 대사 번호. 들어올 때 하나를 고르고, `nextLine()`을 부르면(포켓몬을 누르면)
 * 지금과 다른 대사로 바꾼다 (#289)
 */
export function useIdleLine() {
  const [line, setLine] = useState(() => pickLine(storedLine()))
  useEffect(() => {
    sessionStorage.setItem(LAST_LINE_KEY, String(line))
  }, [line])
  return { line, nextLine: () => setLine(pickLine) }
}
