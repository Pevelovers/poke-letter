import { act, renderHook } from '@testing-library/react'
import { useLetterDelivery } from './useLetterDelivery'

describe('딜리버드의 편지 배달', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    [0, 2000],
    [0.5, 2500],
    [0.99999, 3000],
  ])('난수 %s에서 %sms 후에 배달한다', (random, delay) => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(random)
    const { result, rerender } = renderHook(() => useLetterDelivery(String(delay)))
    act(() => vi.advanceTimersByTime(delay - 1))
    rerender()
    expect(result.current).toBe(false)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe(true)
  })

  it('같은 편지는 즉시 열고 다른 편지에는 연출을 보여 준다', () => {
    vi.useFakeTimers()
    const first = renderHook(() => useLetterDelivery('friend:1'))
    act(() => vi.advanceTimersByTime(3000))
    first.unmount()
    expect(renderHook(() => useLetterDelivery('friend:1')).result.current).toBe(true)
    expect(renderHook(() => useLetterDelivery('reply:1')).result.current).toBe(false)
  })

  it('뒤로 가면 타이머를 정리한다', () => {
    vi.useFakeTimers()
    const { unmount } = renderHook(() => useLetterDelivery('cancel'))
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
