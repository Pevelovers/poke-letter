import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { countdownTo, formatCountdown } from '@/lib/countdown'

/**
 * 편지가 열리기까지 남은 시간 (`DD:HH:MM:SS`, 가운데 정렬). 1초마다 갱신하고, 열린 뒤에는 보이지 않는다 (#262).
 * 랜딩 전체가 매초 다시 그려지지 않도록 이 컴포넌트가 따로 시계를 가진다
 */
export function RevealCountdown({ revealAt }: { revealAt: string }) {
  const now = useNow(1000)
  const left = countdownTo(new Date(revealAt), now)
  if (!left) return null

  return (
    <div className="mb-4 flex flex-col items-center gap-1 text-center select-none">
      {/* 화면 읽기용 이름은 아래 timer가 가진다. 보이는 문구는 읽지 않게 숨긴다 */}
      <span aria-hidden className="text-sm text-muted-foreground">
        {strings.landing.countdownCaption}
      </span>
      <p
        role="timer"
        aria-label={strings.landing.countdownLabel}
        className="font-game text-3xl tracking-wider tabular-nums"
      >
        {formatCountdown(left)}
      </p>
    </div>
  )
}
