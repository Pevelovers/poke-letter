import { useEffect, useState } from 'react'

// 본문 캐시가 만료돼도 같은 탭에서 새로고침하기 전까지는 연출을 반복하지 않는다.
const shown = new Set<string>()

export function useLetterDelivery(letterKey: string) {
  const [arrived, setArrived] = useState(() => shown.has(letterKey))
  useEffect(() => {
    if (arrived) return
    shown.add(letterKey)
    const timer = window.setTimeout(() => setArrived(true), 2000 + Math.floor(Math.random() * 1001))
    return () => window.clearTimeout(timer)
  }, [arrived, letterKey])
  return arrived
}
