import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { PixelActionButton } from '@/components/common/PixelActionButton'

describe('PixelActionButton', () => {
  it('누르면 동작하고, 도트 모서리로 깎은 버튼이다', async () => {
    const onClick = vi.fn()
    render(<PixelActionButton onClick={onClick}>공유하기</PixelActionButton>)

    const button = screen.getByRole('button', { name: '공유하기' })
    await userEvent.click(button)

    expect(onClick).toHaveBeenCalledOnce()
    expect(button.style.clipPath).not.toBe('')
  })

  it('요청 중이면 막고 안내 문구를 보여 준다', async () => {
    const onClick = vi.fn()
    render(
      <PixelActionButton pending pendingLabel="보내는 중" onClick={onClick}>
        보내기
      </PixelActionButton>,
    )

    const button = screen.getByRole('button', { name: '보내는 중' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('비활성화하면 누를 수 없다', () => {
    render(<PixelActionButton disabled>보내기</PixelActionButton>)

    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled()
  })
})
