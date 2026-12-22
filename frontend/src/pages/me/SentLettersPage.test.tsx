import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { apiRequest } from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import type { CreateTreeResponse } from '@/api/types'
import * as letterImage from '@/lib/letter-image'
import { renderRoute } from '@/test/render'

vi.mock('@/lib/letter-image', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/letter-image')>()
  // jsdom에는 캔버스가 없어서 그리는 부분만 바꾼다
  return { ...actual, letterPng: vi.fn() }
})

const letterPng = vi.mocked(letterImage.letterPng)

beforeEach(() => {
  letterPng.mockResolvedValue(new Blob(['png'], { type: 'image/png' }))
  URL.createObjectURL = vi.fn(() => 'blob:letter')
  URL.revokeObjectURL = vi.fn()
})

async function owner(provider: 'kakao' | 'google' = 'kakao') {
  mockLogin(provider)
  return apiRequest<CreateTreeResponse>('/trees', { method: 'POST', body: { nickname: '지우' } })
}

describe('보낸 편지 (#151)', () => {
  it('로그인하지 않은 방문자는 로그인으로 보낸다', async () => {
    await apiRequest('/auth/logout', { method: 'POST' })
    const { router } = renderRoute('/me/letters')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('공개 전에는 내 트리에 링크가 없고 직접 방문해도 목록을 보여 주지 않는다', async () => {
    await owner()
    const { router } = renderRoute('/me')
    await screen.findByText('내 트리 관리')
    expect(screen.queryByRole('link', { name: '보낸 편지 보기' })).not.toBeInTheDocument()
    await router.navigate({ to: '/me/letters' })
    expect(await screen.findByText('12월 25일에 편지가 열리면 볼 수 있어요.')).toBeInTheDocument()
  })

  it('내 트리에서 보낸 편지를 열고 이미지로 저장한다', async () => {
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await userEvent.click(await screen.findByRole('link', { name: '보낸 편지 보기' }))

    // 내가 쓴 편지만 보인다 (샘플 편지 중 피카츄 트리의 빛나 편지 하나)
    const list = await screen.findByRole('list')
    const items = within(list).getAllByRole('button')
    expect(items).toHaveLength(1)
    await userEvent.click(within(list).getByRole('button', { name: /피카츄에게 보낸 편지/ }))

    const dialog = await screen.findByRole('dialog', { name: '피카츄에게 보낸 편지' })
    expect(within(dialog).getByText('메리 크리스마스! 올해도 고마웠어.')).toHaveClass('select-text')
    await userEvent.click(within(dialog).getByRole('button', { name: '이미지로 저장' }))

    const preview = await screen.findByRole('dialog', { name: '편지 이미지' })
    expect(
      await within(preview).findByRole('img', { name: '피카츄에게 보낸 편지 이미지' }),
    ).toHaveAttribute('src', 'blob:letter')
    const download = within(preview).getByRole('link', { name: '이미지 내려받기' })
    expect(download.getAttribute('download')).toMatch(/^pokeletter-sent-\d{8}\.png$/)
    expect(within(preview).getByText(/길게 눌러 저장/)).toBeInTheDocument()
    expect(letterPng).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'sent',
        title: '피카츄에게 보낸 편지',
        subtitle: '보낸 사람 지우',
        content: '메리 크리스마스! 올해도 고마웠어.',
      }),
    )
  })

  it('이미지를 만들지 못하면 알리고 다시 만들 수 있다', async () => {
    letterPng.mockRejectedValueOnce(new Error('PNG_FAILED'))
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me/letters')
    await userEvent.click(await screen.findByRole('button', { name: /피카츄에게 보낸 편지/ }))
    const dialog = await screen.findByRole('dialog', { name: '피카츄에게 보낸 편지' })
    await userEvent.click(within(dialog).getByRole('button', { name: '이미지로 저장' }))

    const preview = await screen.findByRole('dialog', { name: '편지 이미지' })
    expect(await within(preview).findByRole('alert')).toHaveTextContent('이미지를 만들지 못했어요')
    await userEvent.click(within(preview).getByRole('button', { name: '다시 만들기' }))
    expect(await within(preview).findByRole('img')).toBeInTheDocument()
    expect(letterPng).toHaveBeenCalledTimes(2)
  })

  it('보낸 편지가 없으면 포켓몬 트리로 안내한다', async () => {
    await owner('google')
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me/letters')
    expect(await screen.findByText('아직 포켓몬에게 보낸 편지가 없어요.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '포켓몬 트리 찾기' })).toHaveAttribute(
      'href',
      '/pokemon',
    )
  })
})
