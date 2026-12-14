import { useEffect, useState } from 'react'

import { useDevClock } from '@/lib/dev-clock'

/**
 * 현재 시각. 렌더링 중에 Date를 직접 부르지 않도록 상태로 두고 주기적으로 갱신한다.
 * 낮·밤 전환과 D-day 표시는 분 단위면 충분하다.
 */
export function useNow(intervalMs = 60_000): Date {
  const [real, setReal] = useState(() => new Date())
  // 테스트용 임시 시계(목 모드)로 건너뛴 만큼 더한다. 운영에서는 항상 0이다
  const offsetMs = useDevClock((state) => state.offsetMs)
  useEffect(() => {
    const timer = window.setInterval(() => setReal(new Date()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return new Date(real.getTime() + offsetMs)
}
