import { screen } from '@testing-library/react'

import { strings } from '@/config/strings'
import { renderRoute } from '@/test/render'

/** 헤더 영역(banner) */
const header = () => screen.getByRole('banner')

describe('AppHeader (#220)', () => {
  it('랜딩·로그인 등 일반 화면은 서비스 이름과 기본 부제를 보여 준다', async () => {
    renderRoute('/login')
    await screen.findByRole('heading', { level: 1 })

    expect(header()).toHaveTextContent(strings.appName)
    expect(header()).toHaveTextContent(strings.subtitle)
    expect(header()).not.toHaveTextContent(strings.unite.headerSubtitle)
  })

  it('/unite-tree는 부제만 유나이트로 바뀌고 "처음으로" 버튼이 없다', async () => {
    renderRoute('/unite-tree')
    await screen.findByRole('heading', { name: strings.unite.title })

    expect(header()).toHaveTextContent(strings.appName)
    expect(header()).toHaveTextContent(strings.unite.headerSubtitle)
    expect(header()).not.toHaveTextContent(strings.subtitle)
    expect(header().querySelector('a[href="/"]')).toHaveTextContent(strings.appName)
    // 헤더 안에는 서비스 이름 링크뿐이다 (예전의 "처음으로" 버튼은 없다)
    expect(header().querySelectorAll('a, button')).toHaveLength(1)
    expect(header()).not.toHaveTextContent(strings.unite.back)
  })

  it('유나이트 편지를 보낸 뒤 화면도 같은 헤더에 유나이트 부제를 쓴다', async () => {
    renderRoute('/unite-tree/sent')
    await screen.findByRole('heading', { level: 1 })

    expect(header()).toHaveTextContent(strings.unite.headerSubtitle)
    expect(header()).not.toHaveTextContent(strings.subtitle)
  })

  it('서비스 이름을 누르면 처음 화면으로 간다', async () => {
    renderRoute('/unite-tree')
    await screen.findByRole('heading', { name: strings.unite.title })

    expect(header().querySelector('a')).toHaveAttribute('href', '/')
  })
})
