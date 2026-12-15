import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { credits } from '@/config/assets'

import { NoticeFooter } from './NoticeFooter'

describe('NoticeFooter', () => {
  it('DPPt 글꼴의 출처와 라이선스를 링크로 표기한다 (CC BY-SA 3.0)', () => {
    render(<NoticeFooter />)
    expect(screen.getByRole('link', { name: 'Pokemon DPPt' })).toHaveAttribute(
      'href',
      credits.dpptFont.url,
    )
    expect(screen.getByRole('link', { name: 'CC BY-SA 3.0' })).toHaveAttribute(
      'href',
      credits.dpptFont.licenseUrl,
    )
    expect(screen.getByText(/aztecwarrior28/)).toBeInTheDocument()
  })

  it('고지 글자는 선택·끌기가 된다 (연락처 메일을 복사할 수 있다, #218)', () => {
    render(<NoticeFooter />)

    expect(screen.getByRole('contentinfo')).toHaveClass('select-text')
  })

  it('개인정보 처리방침 링크는 하던 화면을 유지하도록 새 창에서 연다 (#217)', () => {
    render(<NoticeFooter />)

    const link = screen.getByRole('link', { name: '개인정보 처리방침' })
    expect(link).toHaveAttribute('href', '/privacy')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('한글 글꼴(Mona를 줄인 파일)의 출처와 라이선스도 링크로 표기한다 (SIL OFL 1.1)', () => {
    render(<NoticeFooter />)
    expect(screen.getByRole('link', { name: 'Mona' })).toHaveAttribute(
      'href',
      credits.hangulFont.url,
    )
    expect(screen.getByRole('link', { name: 'SIL OFL 1.1' })).toHaveAttribute(
      'href',
      credits.hangulFont.licenseUrl,
    )
    expect(screen.getByText(/Monad ABXY/)).toBeInTheDocument()
  })
})
