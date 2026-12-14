import { formatCooldown, markUniteSent, uniteCooldownLeftMs } from './unite-cooldown'

describe('unite-cooldown', () => {
  afterEach(() => localStorage.clear())

  it('보낸 뒤 5분 동안 남은 시간을 알려 주고, 지나면 0이다', () => {
    const sentAt = new Date('2026-12-20T15:00:00+09:00')
    expect(uniteCooldownLeftMs(sentAt)).toBe(0)

    markUniteSent(sentAt)
    expect(uniteCooldownLeftMs(new Date(sentAt.getTime() + 60_000))).toBe(4 * 60_000)
    expect(uniteCooldownLeftMs(new Date(sentAt.getTime() + 5 * 60_000))).toBe(0)
  })

  it('남은 시간을 분·초로 보여 준다', () => {
    expect(formatCooldown(4 * 60_000 + 5_000)).toBe('4분 05초')
    expect(formatCooldown(42_000)).toBe('42초')
  })
})
