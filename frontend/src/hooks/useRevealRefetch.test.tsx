import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useRevealRefetch } from './useRevealRefetch'

const REVEAL_AT = '2026-12-25T00:00:00+09:00'

describe('useRevealRefetch', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-24T23:59:58+09:00') }))
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  function setup(revealed: boolean | undefined) {
    const queryClient = new QueryClient()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const hook = renderHook(({ revealed }) => useRevealRefetch(REVEAL_AT, revealed), {
      wrapper,
      initialProps: { revealed },
    })
    return { invalidate, ...hook }
  }

  it.each([
    [0, 0],
    [0.5, 2500],
    [0.99999, 5000],
  ])('공개 후 %s 비율만큼 기다린 뒤 10초마다 묻는다', (random, delay) => {
    vi.spyOn(Math, 'random').mockReturnValue(random)
    const { invalidate } = setup(false)
    expect(invalidate).not.toHaveBeenCalled()

    vi.advanceTimersByTime(2_000 + delay - 1)
    expect(invalidate).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(invalidate).toHaveBeenCalledTimes(3) // 개인·포켓몬·유나이트 트리

    vi.advanceTimersByTime(9_999)
    expect(invalidate).toHaveBeenCalledTimes(3)
    vi.advanceTimersByTime(1)
    expect(invalidate).toHaveBeenCalledTimes(6)
  })

  it('첫 요청을 기다리다 화면을 벗어나면 취소한다', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const { invalidate, unmount } = setup(false)
    vi.advanceTimersByTime(3_000)
    unmount()
    vi.advanceTimersByTime(60_000)
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('서버가 공개했다고 답하면 더 묻지 않는다', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { invalidate, rerender } = setup(false)
    vi.advanceTimersByTime(2_000)
    const calls = invalidate.mock.calls.length

    rerender({ revealed: true })
    vi.advanceTimersByTime(60_000)
    expect(invalidate).toHaveBeenCalledTimes(calls)
  })

  it('응답을 받기 전에는 묻지 않는다', () => {
    const { invalidate } = setup(undefined)
    vi.advanceTimersByTime(60_000)
    expect(invalidate).not.toHaveBeenCalled()
  })
})
