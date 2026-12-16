import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { setLastLoginProvider } from '@/lib/last-login-provider'
import { renderRoute } from '@/test/render'

describe('LoginPage', () => {
  beforeEach(() => localStorage.clear())

  it('랜딩처럼 장면에 트리를 둔다', async () => {
    renderRoute('/login')

    expect(await screen.findByTestId('tree-scene')).toBeInTheDocument()
    expect(screen.getByTestId('scene-background')).toBeInTheDocument()
  })

  it('첫 방문이면 켜진 제공자를 카카오부터 "시작하기"로 보여 준다', async () => {
    renderRoute('/login')

    await screen.findByRole('button', { name: '카카오로 시작하기' })
    // 테스트용 임시 시계(목 모드) 버튼은 로그인 버튼이 아니므로 뺀다
    const labels = screen
      .getAllByRole('button', { name: /시작하기|계속하기/ })
      .map((button) => button.textContent)
    expect(labels).toEqual(['카카오로 시작하기', '네이버로 시작하기', 'Google로 시작하기'])
    expect(screen.queryByText('최근 로그인')).not.toBeInTheDocument()
  })

  it('마지막으로 쓴 제공자를 맨 위에 "계속하기"로 보여 준다', async () => {
    setLastLoginProvider('google')
    renderRoute('/login')

    await screen.findByRole('button', { name: 'Google로 계속하기' })
    // 테스트용 임시 시계(목 모드) 버튼은 로그인 버튼이 아니므로 뺀다
    const labels = screen
      .getAllByRole('button', { name: /시작하기|계속하기/ })
      .map((button) => button.textContent)
    expect(labels).toEqual(['Google로 계속하기', '카카오로 시작하기', '네이버로 시작하기'])
    // 버튼 아래에 "최근 로그인"을 한 번만 보여 준다
    expect(screen.getAllByText('최근 로그인')).toHaveLength(1)
  })

  it('목 모드에서 로그인하면 내 트리 화면으로 가고 제공자를 기억한다', async () => {
    const { router } = renderRoute('/login')

    await userEvent.click(await screen.findByRole('button', { name: '네이버로 시작하기' }))

    expect(router.state.location.pathname).toBe('/me')
    // 로그인하면 내 트리(처음이면 닉네임 입력) 화면이다. "○○로 로그인했어요" 표시는 없앴다 (#234)
    expect(await screen.findByLabelText('닉네임을 정해 주세요')).toBeInTheDocument()
    expect(screen.queryByText(/로 로그인했어요/)).not.toBeInTheDocument()
    expect(localStorage.getItem('pokeletter:lastLoginProvider')).toBe('naver')
  })

  it('로그인 화면의 처리방침 링크는 로그인 화면을 유지하도록 새 창에서 연다 (#217)', async () => {
    renderRoute('/login')

    const link = await screen.findByRole('link', {
      name: '로그인 전에 개인정보 처리방침을 확인해 주세요.',
    })
    expect(link).toHaveAttribute('href', '/privacy')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('게임 배경 하단에 "로그인 방식을 선택해주세요" 대화상자를 보여 주고, 하얀 카드는 없다', async () => {
    renderRoute('/login')

    const heading = await screen.findByRole('heading', {
      level: 1,
      name: '로그인 방식을 선택해주세요',
    })
    // 대화상자는 배경 장면 안에 있다
    expect(heading.closest('section[data-time]')).not.toBeNull()
    expect(document.querySelector('.bg-\\[\\#F8F8F8\\]')).toBeNull()
  })

  it('로그인 버튼과 처리방침 링크는 배경 장면 아래에 놓인다', async () => {
    renderRoute('/login')

    const scene = (
      await screen.findByRole('heading', { level: 1, name: '로그인 방식을 선택해주세요' })
    ).closest('section[data-time]')!
    const button = await screen.findByRole('button', { name: '카카오로 시작하기' })
    const link = screen.getByRole('link', {
      name: '로그인 전에 개인정보 처리방침을 확인해 주세요.',
    })
    expect(scene).not.toContainElement(button)
    expect(scene).not.toContainElement(link)
    // 문서 순서도 장면 → 버튼
    expect(scene.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('게임 배경 장면은 랜딩과 같은 비율(높이)이다', async () => {
    const sceneRatio = () =>
      document.querySelector<HTMLElement>('section[data-time]')?.style.aspectRatio
    const login = renderRoute('/login')
    await screen.findByRole('heading', { level: 1, name: '로그인 방식을 선택해주세요' })
    const loginRatio = sceneRatio()
    login.unmount()
    renderRoute('/')
    await screen.findByRole('heading', { level: 1 })

    expect(loginRatio).toBeTruthy()
    expect(sceneRatio()).toBe(loginRatio)
  })
})
