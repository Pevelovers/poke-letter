import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { NoticeFooter } from './NoticeFooter'

describe('NoticeFooter', () => {
  it('글꼴은 게임 글꼴(DPPt + Pixel Hangul)이고 글꼴 출처는 표기하지 않는다 (처리방침 맨 아래로 옮김)', () => {
    render(<NoticeFooter />)

    const footer = screen.getByRole('contentinfo')
    expect(footer).not.toHaveClass('font-sans')
    expect(screen.queryByRole('link', { name: 'Pokemon DPPt' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mona' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '개인정보 처리방침' })).toHaveAttribute(
      'href',
      '/privacy',
    )
  })

  it('고지 글자는 선택·끌기가 된다 (연락처 메일을 복사할 수 있다, #218)', () => {
    render(<NoticeFooter />)

    expect(screen.getByRole('contentinfo')).toHaveClass('select-text')
  })

  it('개인정보 처리방침 링크는 하던 화면을 유지하도록 새 창에서 연다 (#217)', () => {
    render(<NoticeFooter />)

    const link = screen.getByRole('link', { name: '개인정보 처리방침' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })
})
