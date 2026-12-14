const KEY = 'pokeletter:uniteLastSentAt'

/** 유나이트 작별 편지를 보낸 뒤 같은 브라우저에서 기다리는 시간 (POL-UNI-03) */
export const UNITE_COOLDOWN_MS = 5 * 60_000

/**
 * 마지막으로 보낸 시각을 이 브라우저에만 적어 둔다. 화면에서만 막으며 우회할 수 있음을 알고 정한 규칙이고,
 * 서버는 따로 IP 횟수를 제한한다 (POL-UNI-03, POL-ABU-01). 서버로 보내지 않는다
 */
export function markUniteSent(now: Date) {
  try {
    localStorage.setItem(KEY, String(now.getTime()))
  } catch {
    // 저장소를 못 쓰면 대기 없이 보낼 수 있다. 서버 IP 제한이 남아 있다
  }
}

/** 더 기다려야 하는 시간(ms). 기다릴 필요가 없으면 0 */
export function uniteCooldownLeftMs(now: Date): number {
  try {
    const sentAt = Number(localStorage.getItem(KEY))
    if (!Number.isFinite(sentAt) || sentAt <= 0) return 0
    return Math.max(0, sentAt + UNITE_COOLDOWN_MS - now.getTime())
  } catch {
    return 0
  }
}

/** 남은 시간을 "4분 05초"처럼 보여 준다 */
export function formatCooldown(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const minutes = Math.floor(total / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return minutes > 0 ? `${minutes}분 ${seconds}초` : `${total}초`
}
