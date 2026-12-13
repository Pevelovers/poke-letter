import { strings } from '@/config/strings'

/** 쓰기 전에 남은 횟수, 못 보내는 이유, 답장 예약 여부를 알려 준다 (TD-27, US-14 E1~E3) */
export function QuotaNotice({
  blockedReason,
  left,
  limit,
  replyReserved,
}: {
  blockedReason: string | null
  left: number
  limit: number
  /** 답장이 이미 예약됐으면 포켓몬 이름 */
  replyReserved: string | null
}) {
  return (
    <div className="flex flex-col gap-1 text-center text-sm">
      {blockedReason ? (
        <p role="status" className="font-medium text-destructive">
          {blockedReason}
        </p>
      ) : (
        <p className="text-muted-foreground">{strings.pokemonTree.quotaLeft(left, limit)}</p>
      )}
      {replyReserved && (
        <p className="text-muted-foreground">{strings.pokemonTree.replyReserved(replyReserved)}</p>
      )}
    </div>
  )
}
