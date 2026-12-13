import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderRoute } from '@/test/render'

describe('LoginPage', () => {
  it('켜진 제공자의 로그인 버튼을 카카오부터 보여 준다', async () => {
    renderRoute('/login')

    await screen.findByRole('button', { name: '카카오 로그인' })
    const labels = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))
    expect(labels).toEqual(['카카오 로그인', '네이버 로그인', 'Sign in with Google'])
  })

  it('목 모드에서 로그인하면 내 트리 화면으로 가고 제공자를 표시한다', async () => {
    const { router } = renderRoute('/login')

    await userEvent.click(await screen.findByRole('button', { name: '네이버 로그인' }))

    expect(router.state.location.pathname).toBe('/me')
    expect(await screen.findByText('네이버로 로그인했어요')).toBeInTheDocument()
  })
})
