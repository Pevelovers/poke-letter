import { useTrackOnce } from '@/hooks/useTrackOnce'

import { strings } from '@/config/strings'

/** 쓰기 전에 남은 횟수나 못 보내는 이유를 알려 준다 (TD-27, US-14 E1~E2). 답장 예약은 서프라이즈라 알리지 않는다 */
export function QuotaNotice({
  blockedReason,
  left,
  limit,
}: {
  blockedReason: string | null
  left: number
  limit: number
}) {
  useTrackOnce(
    'error_view',
    { error_code: left <= 0 ? 'LETTER_LIMIT' : 'LETTER_BLOCKED' },
    blockedReason !== null,
  )
  return (
    <div className="flex flex-col gap-1 text-center text-sm">
      {blockedReason ? (
        <p role="status" className="font-medium text-destructive">
          {blockedReason}
        </p>
      ) : (
        <p className="text-muted-foreground">{strings.pokemonTree.quotaLeft(left, limit)}</p>
      )}
    </div>
  )
}
