/** 남은 시간을 일·시·분·초로 나눈 값 */
export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
}

/**
 * 공개 시각까지 남은 시간. 이미 지났으면 `null`이다.
 * 남은 초를 내림해서 센다. 시각이 막 지난 순간에도 00:00:00:00을 보여 주지 않는다
 */
export function countdownTo(target: Date, now: Date): CountdownParts | null {
  const totalSeconds = Math.floor((target.getTime() - now.getTime()) / 1000)
  if (totalSeconds <= 0) return null
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  }
}

/** `DD:HH:MM:SS` 형식. 일이 100 이상이어도 자릿수만 늘어난다 */
export function formatCountdown({ days, hours, minutes, seconds }: CountdownParts): string {
  const two = (value: number) => String(value).padStart(2, '0')
  return `${two(days)}:${two(hours)}:${two(minutes)}:${two(seconds)}`
}
