import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useRevealRefetch } from './useRevealRefetch'

const REVEAL_AT = '2026-12-25T00:00:00+09:00'

describe('useRevealRefetch', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-24T23:59:58+09:00') }))
  afterEach(() => vi.useRealTimers())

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

  it('남은 시간이 0이 되면 서버에 다시 묻고, 아직 공개 전이면 계속 묻는다', () => {
    const { invalidate } = setup(false)
    expect(invalidate).not.toHaveBeenCalled()

    vi.advanceTimersByTime(2_000)
    expect(invalidate).toHaveBeenCalledTimes(3) // 개인·포켓몬·유나이트 트리

    vi.advanceTimersByTime(10_000)
    expect(invalidate).toHaveBeenCalledTimes(6)
  })

  it('서버가 공개했다고 답하면 더 묻지 않는다', () => {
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
