import { useNow } from '@/hooks/useNow'
import { countdownTo, formatCountdown } from '@/lib/countdown'

interface CountdownProps {
  /** 이 시각(ISO-8601)까지 남은 시간을 보여 준다 */
  until: string
  /** 숫자 위에 보이는 문구 */
  caption: string
  /** 화면 읽기용 이름 */
  label: string
}

/**
 * 남은 시간 (`DD:HH:MM:SS`, 가운데 정렬). 1초마다 갱신하고, 시각이 지나면 보이지 않는다 (#262).
 * 랜딩의 편지 공개와 포켓몬 유나이트 서비스 종료가 함께 쓴다. 화면 전체가 매초 다시 그려지지 않도록 따로 시계를 가진다
 */
export function Countdown({ until, caption, label }: CountdownProps) {
  const now = useNow(1000)
  const left = countdownTo(new Date(until), now)
  if (!left) return null

  return (
    <div className="mb-4 flex flex-col items-center gap-1 text-center select-none">
      {/* 화면 읽기용 이름은 아래 timer가 가진다. 보이는 문구는 읽지 않게 숨긴다 */}
      <span aria-hidden className="text-sm text-muted-foreground">
        {caption}
      </span>
      <p role="timer" aria-label={label} className="font-game text-3xl tracking-wider tabular-nums">
        {formatCountdown(left)}
      </p>
    </div>
  )
}
