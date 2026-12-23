import { SEOUL_SUN_TIMES } from './sun-times'

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** 기기 시각과 상관없이 한국 시간의 달력 값을 돌려준다 */
function toKstParts(date: Date) {
  const kst = new Date(date.getTime() + KST_OFFSET_MS)
  return {
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
    minutes: kst.getUTCHours() * 60 + kst.getUTCMinutes(),
    dayNumber: Math.floor(kst.getTime() / DAY_MS),
  }
}

/** 공개일까지 남은 날 수 (KST 자정 기준). 공개일 당일과 그 뒤는 0 */
export function daysUntil(revealAt: string, now: Date): number {
  const diff = toKstParts(new Date(revealAt)).dayNumber - toKstParts(now).dayNumber
  return Math.max(0, diff)
}

function toMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * 서울 일출·일몰 시각으로 낮인지 판단한다 (F-TRE-10).
 * 표에 없는 날짜(서비스 기간 밖)는 표의 가장 가까운 끝 값을 쓴다.
 */
export function isDaytimeInSeoul(now: Date): boolean {
  const { month, day, minutes } = toKstParts(now)
  const key = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const row =
    SEOUL_SUN_TIMES.find(([date]) => date === key) ??
    (month >= 2 && month <= 11 ? SEOUL_SUN_TIMES.at(-1)! : SEOUL_SUN_TIMES[0])
  return minutes >= toMinutes(row[1]) && minutes < toMinutes(row[2])
}

const dateTimeInSeoul = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** 편지를 쓴 시각을 서울 기준으로 보여 준다. 예: "2026년 12월 19일 21:14" */
export function formatDateTime(iso: string): string {
  return dateTimeInSeoul.format(new Date(iso))
}

const SEOUL_OFFSET_MS = 9 * 3_600_000
/** 편지 한도·인기 순위 구간 길이 (3시간, #272) */
export const LETTER_WINDOW_MS = 3 * 3_600_000

/**
 * 지금이 든 3시간 구간(KST 0·3·6·9·12·15·18·21시 시작)의 시작과 끝 (POL-PUB-05, #272, 이전: 6시간 #174).
 * 서버가 `windowEndsAt`을 주므로 화면은 쓰지 않고, 목 API가 한도를 셀 때 쓴다
 */
export function letterWindow(now: Date): { start: Date; end: Date } {
  const start =
    Math.floor((now.getTime() + SEOUL_OFFSET_MS) / LETTER_WINDOW_MS) * LETTER_WINDOW_MS -
    SEOUL_OFFSET_MS
  return { start: new Date(start), end: new Date(start + LETTER_WINDOW_MS) }
}

/** 한도가 다시 채워지는 시각을 서울 기준 "18시"처럼 보여 준다. 0시는 "자정" */
export function formatResetHour(iso: string): string {
  const hour = (new Date(iso).getUTCHours() + 9) % 24
  return hour === 0 ? '자정' : `${hour}시`
}
