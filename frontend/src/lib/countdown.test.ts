import { countdownTo, formatCountdown } from '@/lib/countdown'

const open = new Date('2026-12-25T00:00:00+09:00')

describe('countdown (#262)', () => {
  it('남은 시간을 일·시·분·초로 나눈다', () => {
    // 12/17 12:00 → 12/25 00:00 = 7일 12시간
    expect(countdownTo(open, new Date('2026-12-17T12:00:00+09:00'))).toEqual({
      days: 7,
      hours: 12,
      minutes: 0,
      seconds: 0,
    })
    expect(countdownTo(open, new Date('2026-12-24T22:58:57+09:00'))).toEqual({
      days: 0,
      hours: 1,
      minutes: 1,
      seconds: 3,
    })
  })

  it('1초 미만 남아도 남은 초를 내림해 지난 것으로 본다', () => {
    expect(countdownTo(open, new Date('2026-12-24T23:59:59.500+09:00'))).toBeNull()
    expect(countdownTo(open, new Date('2026-12-24T23:59:58.900+09:00'))).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    })
  })

  it('열린 시각과 그 뒤에는 null이다', () => {
    expect(countdownTo(open, open)).toBeNull()
    expect(countdownTo(open, new Date('2026-12-26T00:00:00+09:00'))).toBeNull()
  })

  it('DD:HH:MM:SS로 두 자리씩 채워 보여 준다', () => {
    expect(formatCountdown({ days: 7, hours: 2, minutes: 5, seconds: 9 })).toBe('07:02:05:09')
    expect(formatCountdown({ days: 0, hours: 0, minutes: 0, seconds: 1 })).toBe('00:00:00:01')
    expect(formatCountdown({ days: 100, hours: 23, minutes: 59, seconds: 59 })).toBe('100:23:59:59')
  })
})
