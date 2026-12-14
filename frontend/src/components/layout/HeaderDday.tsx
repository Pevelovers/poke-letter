import { useQuery } from '@tanstack/react-query'

import { configQuery } from '@/api/queries'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { daysUntil } from '@/lib/time'

/**
 * 헤더의 서비스 이름 옆 남은 날 (D-10, 당일 D-DAY). 공개 시각이 지나면 보이지 않는다.
 * 공개 여부 자체는 각 트리 화면이 서버 응답으로 판단한다 (POL-RVL-04)
 */
export function HeaderDday() {
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  if (!config || now.getTime() >= Date.parse(config.revealAt)) return null
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 font-game text-sm text-accent-foreground">
      {strings.common.dDay(daysUntil(config.revealAt, now))}
    </span>
  )
}
