import { screen } from '@testing-library/react'

import { appConfig } from '@/config/app'
import { renderRoute } from '@/test/render'

describe('PrivacyPage', () => {
  it('처리방침 제목, 보관 기간, 국외 이전, 연락처를 보여 준다', async () => {
    renderRoute('/privacy')

    expect(await screen.findByRole('heading', { name: '개인정보 처리방침' })).toBeInTheDocument()
    expect(screen.getByText(/2027년 3월 23일까지 보관/)).toBeInTheDocument()
    expect(screen.getByText(/일본\(오사카 리전\)/)).toBeInTheDocument()
    expect(screen.getByText(`이메일: ${appConfig.contactEmail}`)).toBeInTheDocument()
  })

  it('모든 화면 하단에서 처리방침으로 갈 수 있다', async () => {
    renderRoute('/')

    const links = await screen.findAllByRole('link', { name: '개인정보 처리방침' })
    expect(links[0]).toHaveAttribute('href', '/privacy')
  })
})
