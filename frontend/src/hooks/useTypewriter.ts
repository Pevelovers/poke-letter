import { useEffect, useState } from 'react'

/** 한 글자가 나오는 간격(ms). 화면에서 보고 정한다 */
export const TYPING_INTERVAL_MS = 40

/** 기기의 "동작 줄이기"가 켜져 있는지. 켜져 있으면 효과 없이 바로 전체를 보여 준다 */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * 문구를 한 글자씩 보여 준다. 문구가 바뀌면 처음부터 다시 쓰려면 호출하는 쪽이 `key={text}`로 다시 그린다.
 * `visible`은 지금까지 나온 글자, `hidden`은 아직 나오지 않은 나머지다. 둘을 이으면 늘 전체 문구다.
 * 줄바꿈은 글자 간격을 기다리지 않는다. `skip()`을 부르면 남은 글자를 바로 보여 준다
 */
export function useTypewriter(text: string) {
  // 글자 수는 코드 포인트 기준으로 센다 (이모지 등이 반으로 잘리지 않게)
  const chars = Array.from(text)
  const [count, setCount] = useState(() => (prefersReducedMotion() ? chars.length : 0))
  const done = count >= chars.length

  useEffect(() => {
    if (done) return
    const wait = Array.from(text)[count] === '\n' ? 0 : TYPING_INTERVAL_MS
    const id = window.setTimeout(() => setCount((current) => current + 1), wait)
    return () => window.clearTimeout(id)
  }, [count, done, text])

  return {
    visible: chars.slice(0, count).join(''),
    hidden: chars.slice(count).join(''),
    done,
    skip: () => setCount(chars.length),
  }
}
