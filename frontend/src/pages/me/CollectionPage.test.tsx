import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { apiRequest } from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import type { CreateTreeResponse } from '@/api/types'
import { assets } from '@/config/assets'
import { renderRoute } from '@/test/render'

async function owner() {
  mockLogin('kakao')
  return apiRequest<CreateTreeResponse>('/trees', { method: 'POST', body: { nickname: '지우' } })
}

describe('받은 포켓몬 보기', () => {
  it('로그인하지 않은 방문자는 로그인으로 보낸다', async () => {
    await apiRequest('/auth/logout', { method: 'POST' })
    const { router } = renderRoute('/me/collection')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('공개 전에는 링크를 숨기고 직접 방문해도 내용을 보여 주지 않는다', async () => {
    await owner()
    const { router } = renderRoute('/me')
    await screen.findByText('내 트리 관리')
    expect(screen.queryByText('받은 포켓몬 보기')).not.toBeInTheDocument()
    await router.navigate({ to: '/me/collection' })
    expect(await screen.findByText(/12월 25일에 열려요/)).toBeInTheDocument()
  })

  it('친구 편지가 없으면 빈 상태를 안내한다', async () => {
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const { router } = renderRoute('/me')
    await screen.findByText('내 트리 관리')
    expect(screen.queryByRole('link', { name: '받은 포켓몬 보기' })).not.toBeInTheDocument()
    await router.navigate({ to: '/me/collection' })
    expect(await screen.findByText('아직 받은 포켓몬이 없어요.')).toBeInTheDocument()
  })

  it('같은 포켓몬을 묶고 색이 다른 포켓몬은 나눠서 보낸 사람을 보여 준다', async () => {
    const { treeId } = await owner()
    for (const [nickname, shiny] of [
      ['이슬', false],
      ['웅이', false],
      ['로사', true],
    ] as const) {
      await apiRequest(`/trees/${treeId}/messages`, {
        method: 'POST',
        body: {
          requestId: crypto.randomUUID(),
          nickname,
          shiny,
          characterId: 2500,
          ballId: 4,
          content: '안녕',
          allowMasking: false,
        },
      })
    }
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    // 새 답장이 있어 답장 탭부터 보인다. 받은 포켓몬 보기는 친구 편지 탭에만 있다
    await userEvent.click(await screen.findByRole('button', { name: '친구 편지' }))
    await userEvent.click(await screen.findByRole('link', { name: '받은 포켓몬 보기' }))
    const regular = (await screen.findByText('피카츄')).closest('li')!
    expect(regular).toHaveTextContent('이슬, 웅이')
    const shiny = screen.getByText('색이 다른 피카츄').closest('li')!
    expect(shiny).toHaveTextContent('로사')
    expect(shiny.querySelector('[data-shiny="true"]')).toBeInTheDocument()
    expect(regular.querySelector('[data-shiny="true"]')).toBeNull()
    expect(screen.queryByText(/×2/)).not.toBeInTheDocument()
    expect(regular.querySelector('button')).toBeNull()
    const image = regular.querySelector('img')!
    fireEvent.error(image)
    expect(regular.querySelector('img')).toHaveAttribute('src', assets.defaultOrnament)
  })
})
