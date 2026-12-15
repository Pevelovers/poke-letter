import { act, fireEvent, render, screen } from '@testing-library/react'

import { TypingDialog } from '@/components/common/TypingDialog'
import { TYPING_INTERVAL_MS } from '@/hooks/useTypewriter'

const typed = () => screen.getByTestId('typed-text').textContent

/** 글자마다 다음 타이머가 다시 그린 뒤에 걸리므로, 글자 수만큼 나눠서 시간을 보낸다 */
function typeChars(count: number) {
  for (let i = 0; i < count; i++) act(() => vi.advanceTimersByTime(TYPING_INTERVAL_MS))
}

describe('TypingDialog', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('문구를 한 글자씩 보여 주고, 전체 문구는 처음부터 문서에 있다', () => {
    render(<TypingDialog text="마음을 전하세요" />)

    expect(typed()).toBe('')
    // 아직 나오지 않은 글자도 투명하게 자리를 잡고 있어 화면 읽기에는 전체가 읽힌다
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('마음을 전하세요')

    typeChars(3)
    expect(typed()).toBe('마음을')

    typeChars(20)
    expect(typed()).toBe('마음을 전하세요')
  })

  it('줄바꿈은 글자 간격을 기다리지 않는다', () => {
    render(<TypingDialog text={'가\n나'} />)

    typeChars(1)
    expect(typed()).toBe('가')
    act(() => vi.advanceTimersByTime(0))
    expect(typed()).toBe('가\n')
  })

  it('나오는 중에 누르면 전체 문구를 바로 보여 준다', () => {
    render(<TypingDialog text="마음을 전하세요" />)
    typeChars(2)
    expect(typed()).toBe('마음')

    fireEvent.click(screen.getByRole('heading', { level: 1 }))

    expect(typed()).toBe('마음을 전하세요')
  })

  it('문구가 바뀌면 처음부터 다시 쓴다', () => {
    const { rerender } = render(<TypingDialog text="마음을 전하세요" />)
    typeChars(20)
    expect(typed()).toBe('마음을 전하세요')

    rerender(<TypingDialog text="눈이 내리기 시작했다!" />)
    expect(typed()).toBe('')
    typeChars(2)
    expect(typed()).toBe('눈이')
  })

  it('이모지처럼 두 칸을 차지하는 글자도 반으로 잘리지 않는다', () => {
    render(<TypingDialog text="👍좋아" />)

    typeChars(1)
    expect(typed()).toBe('👍')
  })

  it('동작 줄이기가 켜져 있으면 효과 없이 바로 전체를 보여 준다', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true } as MediaQueryList))
    render(<TypingDialog text="마음을 전하세요" />)

    expect(typed()).toBe('마음을 전하세요')
  })

  it('글자는 16px(text-base)다 — Mona12 한글이 DPPt보다 넓어 20px면 헤드라인이 3줄이 된다 (#207)', () => {
    render(<TypingDialog text="마음을 전하세요" />)

    const box = screen.getByRole('heading', { level: 1 }).parentElement!
    expect(box).toHaveClass('text-base')
    expect(box).not.toHaveClass('text-xl')
  })

  it('두 줄이 붙어 보이지 않게 줄 간격을 넉넉히(1.7) 둔다 (#232)', () => {
    render(<TypingDialog text={'마음을 전하세요\n친구에게'} />)

    const box = screen.getByRole('heading', { level: 1 }).parentElement!
    expect(box).toHaveClass('leading-[1.7]')
    expect(box).not.toHaveClass('leading-[1.35]')
  })
})
