/**
 * 공유 링크의 짧은 표시 `?s=` (F-ANL). 두 글자로 나눠 준 방법과 트리 종류를 담는다.
 * 도착하면 GA4에는 `utm_*`로 기록하고 주소창에서는 지운다
 */
const METHODS = { c: 'copy_link', w: 'web_share' } as const
const TARGETS = { f: 'friend', p: 'pokemon', u: 'unite' } as const

export type ShareMethod = (typeof METHODS)[keyof typeof METHODS]
export type ShareTarget = (typeof TARGETS)[keyof typeof TARGETS]

const codeOf = (table: Record<string, string>, value: string) =>
  Object.keys(table).find((code) => table[code] === value) ?? ''

export function shareUrlOf(path: string, method: ShareMethod, target: ShareTarget): string {
  return `${window.location.origin}${path}?s=${codeOf(METHODS, method)}${codeOf(TARGETS, target)}`
}

/** `s` 값을 utm 값으로 바꾼다. 모르는 값이면 null */
export function utmOf(mark: string): Record<string, string> | null {
  const method = METHODS[mark[0] as keyof typeof METHODS]
  const target = TARGETS[mark[1] as keyof typeof TARGETS]
  if (mark.length !== 2 || !method || !target) return null
  return { utm_source: 'share', utm_medium: method, utm_campaign: target }
}
