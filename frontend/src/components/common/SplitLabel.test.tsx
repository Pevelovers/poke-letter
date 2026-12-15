import { render, screen } from '@testing-library/react'

import { SplitLabel } from '@/components/common/SplitLabel'

describe('SplitLabel', () => {
  it('첫 공백을 경계로 두 단어를 가운데 양쪽에 붙인다', () => {
    render(
      <button aria-label="포켓몬 유나이트">
        <SplitLabel text="포켓몬 유나이트" />
      </button>,
    )

    const left = screen.getByText('포켓몬')
    const right = screen.getByText('유나이트')
    expect(left).toHaveClass('justify-self-end')
    expect(right).toHaveClass('justify-self-start')
    // 읽어 주는 이름은 전체 글자다
    expect(screen.getByRole('button', { name: '포켓몬 유나이트' })).toBeInTheDocument()
  })

  it('공백이 둘 이상이어도 첫 공백에서만 나눈다', () => {
    render(<SplitLabel text="유나이트 트리 보기" />)

    expect(screen.getByText('유나이트')).toBeInTheDocument()
    expect(screen.getByText('트리 보기')).toBeInTheDocument()
  })

  it('공백이 없으면 글자 그대로 둔다', () => {
    render(<SplitLabel text="유나이트" />)

    expect(screen.getByText('유나이트')).toBeInTheDocument()
    expect(document.querySelector('.grid')).toBeNull()
  })
})
