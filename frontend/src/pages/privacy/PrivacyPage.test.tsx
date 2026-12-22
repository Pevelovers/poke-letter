import { screen } from '@testing-library/react'

import { appConfig } from '@/config/app'
import { credits } from '@/config/assets'
import { renderRoute } from '@/test/render'

describe('PrivacyPage', () => {
  it('처리방침 제목, 보관 기간, 국외 이전, 연락처를 보여 준다', async () => {
    renderRoute('/privacy')

    expect(await screen.findByRole('heading', { name: '개인정보 처리방침' })).toBeInTheDocument()
    expect(screen.getByText(/2027년 3월 31일까지 보관하고, 4월 1일 0시/)).toBeInTheDocument()
    expect(screen.getByText(/일본\(오사카 리전\)/)).toBeInTheDocument()
    expect(screen.getByText(`이메일: ${appConfig.contactEmail}`)).toBeInTheDocument()
  })

  it('모든 화면 하단에서 처리방침으로 갈 수 있다', async () => {
    renderRoute('/')

    const links = await screen.findAllByRole('link', { name: '개인정보 처리방침' })
    expect(links[0]).toHaveAttribute('href', '/privacy')
  })

  it('게임 배경 그림을 깔지 않는다', async () => {
    const privacy = renderRoute('/privacy')
    await screen.findByRole('heading', { name: '개인정보 처리방침' })
    expect(document.querySelector('.bg-scene-grass')).toBeNull()
    privacy.unmount()

    // 다른 화면(로그인)에는 있다
    renderRoute('/login')
    await screen.findByRole('heading', { name: '로그인 방식을 선택해주세요' })
    expect(document.querySelector('.bg-scene-grass')).not.toBeNull()
  })

  it('글꼴 출처와 라이선스를 맨 아래에 링크로 표기한다 (DPPt CC BY-SA 3.0, Mona SIL OFL 1.1)', async () => {
    renderRoute('/privacy')
    await screen.findByRole('heading', { name: '개인정보 처리방침' })

    for (const [name, url] of [
      ['Pokemon DPPt', credits.dpptFont.url],
      ['CC BY-SA 3.0', credits.dpptFont.licenseUrl],
      ['Mona', credits.hangulFont.url],
      ['SIL OFL 1.1', credits.hangulFont.licenseUrl],
    ] as const) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', url)
    }
    expect(screen.getByText(/aztecwarrior28/)).toBeInTheDocument()
    expect(screen.getByText(/Monad ABXY/)).toBeInTheDocument()
    // 본문(PrivacyContent) 뒤, 페이지 맨 아래에 있다
    const credit = screen.getByRole('link', { name: 'Pokemon DPPt' }).closest('p')!
    expect(credit.nextElementSibling).toBeNull()
    expect(credit.textContent).toMatch(/^글꼴:/)
  })
})
