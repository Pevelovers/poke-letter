import { useQuery, useQueryClient } from '@tanstack/react-query'

import { DEV_SAMPLE_DAYS_AGO, seedMockLetters } from '@/api/mock/sample-letters'
import { configQuery } from '@/api/queries'
import { strings } from '@/config/strings'
import { appNow, useDevClock } from '@/lib/dev-clock'
import { LETTER_WINDOW_MS } from '@/lib/time'

/** 임시 시각을 "12/25 00:00"처럼 서울 기준으로 보여 준다 */
function formatNow(date: Date): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}

/**
 * 테스트용 임시 시계 (목 모드 전용, 운영에서는 그리지 않는다). 12/25로 건너뛰거나 편지 구간(3시간)씩 앞으로 보낸다.
 * "샘플 편지"는 가짜 편지가 없는 목에 샘플 편지를 채운다 (#240).
 * 시각 값은 메모리에만 있어 새로고침하면 오늘로 돌아온다. 서버가 공개 여부와 편지 한도를 정하는 실서버에서는
 * 시각을 바꿀 수 없다 — 그쪽은 BE 테스트의 가짜 시계나 DB 시각 조정으로 확인한다
 */
export function DevClockToolbar() {
  const queryClient = useQueryClient()
  const { data: config } = useQuery(configQuery)
  const offsetMs = useDevClock((state) => state.offsetMs)
  const setOffset = useDevClock((state) => state.setOffset)

  const change = (next: number) => {
    setOffset(next)
    // 목 서버가 바뀐 시각으로 다시 답하도록 받아 둔 데이터를 모두 새로 받는다
    void queryClient.invalidateQueries()
  }
  const { devClock: text } = strings

  return (
    <div
      role="toolbar"
      aria-label="임시 시계"
      className="fixed bottom-16 left-1/2 z-[60] flex w-max max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-full bg-foreground/85 px-2 py-1 font-sans text-xs whitespace-nowrap text-background shadow sm:bottom-2"
    >
      {offsetMs !== 0 && <span>{text.now(formatNow(appNow()))}</span>}
      <button
        type="button"
        className="rounded-full bg-background/20 px-2 py-0.5"
        disabled={!config}
        onClick={() => config && change(Date.parse(config.revealAt) + 5_000 - Date.now())}
      >
        {text.skipToReveal}
      </button>
      <button
        type="button"
        className="rounded-full bg-background/20 px-2 py-0.5"
        onClick={() => change(offsetMs + LETTER_WINDOW_MS)}
      >
        {text.advance}
      </button>
      <button
        type="button"
        className="rounded-full bg-background/20 px-2 py-0.5"
        onClick={() => {
          // 날짜를 앞당겨 채워 랜딩이 방금 끝난 3시간 구간에 걸린 편지만 달지 않게 한다 (#260)
          seedMockLetters(DEV_SAMPLE_DAYS_AGO, true)
          // 채운 편지가 바로 보이도록 받아 둔 데이터를 모두 새로 받는다
          void queryClient.invalidateQueries()
        }}
      >
        {text.sampleLetters}
      </button>
      {offsetMs !== 0 && (
        <button
          type="button"
          className="rounded-full bg-background/20 px-2 py-0.5"
          onClick={() => change(0)}
        >
          {text.reset}
        </button>
      )}
    </div>
  )
}
