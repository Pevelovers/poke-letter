import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { renderRoute } from '@/test/render'

const robots = () => document.head.querySelector('meta[name="robots"]')

describe('없는 주소', () => {
  it('404 화면과 처음으로 가는 버튼을 보여 주고 검색에서 뺀다', async () => {
    const { router } = renderRoute('/no-such-page')

    expect(
      await screen.findByRole('heading', { name: '페이지를 찾을 수 없어요' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(robots()).toHaveAttribute('content', 'noindex'))

    await userEvent.click(screen.getByRole('link', { name: '처음으로' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('없는 트리와 없는 포켓몬 화면도 검색에서 뺀다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path.startsWith('/trees/') || path.startsWith('/pokemon-trees/')
        ? Promise.reject(new ApiError(404, { code: 'NOT_FOUND', message: '없음' }))
        : original(path, options),
    )

    const tree = renderRoute('/t/abcdefghij')
    expect(await screen.findByText('트리를 찾을 수 없어요')).toBeInTheDocument()
    await waitFor(() => expect(robots()).toHaveAttribute('content', 'noindex'))
    tree.unmount()
    expect(robots()).toBeNull()

    renderRoute('/pokemon/99999')
    expect(await screen.findByText('포켓몬을 찾을 수 없어요')).toBeInTheDocument()
    await waitFor(() => expect(robots()).toHaveAttribute('content', 'noindex'))
  })

  it('정상 화면에는 noindex가 없다', async () => {
    renderRoute('/')
    await screen.findByRole('link', { name: '내 트리 만들기' })
    expect(robots()).toBeNull()
  })
})
