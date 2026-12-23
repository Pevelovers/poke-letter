import { fireEvent, screen, waitFor, within } from '@testing-library/react'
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

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

beforeEach(() => {
  letterPng.mockResolvedValue(new Blob(['png'], { type: 'image/png' }))
  URL.createObjectURL = vi.fn(() => 'blob:letter')
  URL.revokeObjectURL = vi.fn()
})

async function owner(provider: 'kakao' | 'google' = 'kakao') {
  mockLogin(provider)
  return apiRequest<CreateTreeResponse>('/trees', { method: 'POST', body: { nickname: '지우' } })
}

describe('내 트리의 보낸 편지 탭 (#151)', () => {
  it('로그인하지 않은 방문자는 로그인으로 보낸다', async () => {
    await apiRequest('/auth/logout', { method: 'POST' })
    const { router } = renderRoute('/me?tab=sent')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('공개 전에는 탭이 없고 주소로 와도 목록 대신 트리를 보여 준다', async () => {
    await owner()
    renderRoute('/me?tab=sent')
    await screen.findByText('내 트리 관리')
    expect(screen.queryByRole('group', { name: '편지 종류' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '보낸 편지' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '보낸 편지' })).not.toBeInTheDocument()
    expect(screen.getByTestId('tree-scene')).toBeInTheDocument()
  })

  it('포켓몬에게 보낸 편지가 없으면 공개 후에도 탭이 없다', async () => {
    await owner('google')
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me?tab=sent')
    await screen.findByText('내 트리 관리')
    expect(screen.queryByRole('group', { name: '편지 종류' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '보낸 편지' })).not.toBeInTheDocument()
  })

  it('예전 주소(/me/letters)는 보낸 편지 탭으로 보낸다', async () => {
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const { router } = renderRoute('/me?tab=sent')
    expect(await screen.findByRole('heading', { name: '보낸 편지' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/me')
    expect(router.state.location.search).toEqual({ tab: 'sent' })
  })

  it('세 번째 탭에서 목록을 보고 다른 탭으로 돌아가며, 주소에 탭을 남긴다', async () => {
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const { router } = renderRoute('/me')
    const sent = await screen.findByRole('button', { name: '보낸 편지', pressed: false })
    await userEvent.click(sent)
    expect(await screen.findByRole('heading', { name: '보낸 편지' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '보낸 편지', pressed: true })).toBeInTheDocument()
    expect(screen.queryByTestId('tree-scene')).not.toBeInTheDocument()
    expect(router.state.location.search).toEqual({ tab: 'sent' })
    // 돌아가기 버튼 없이 다른 탭이 곧 트리다. 포켓몬 트리 구경하기는 답장 탭과 같이 둔다
    expect(screen.queryByRole('link', { name: /돌아가기/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '포켓몬 트리 구경하기' })).toHaveAttribute(
      'href',
      '/pokemon',
    )
    expect(screen.queryByRole('link', { name: '받은 포켓몬 보기' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '친구 편지' }))
    expect(await screen.findByTestId('tree-scene')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '보낸 편지' })).not.toBeInTheDocument()
    expect(router.state.location.search).toEqual({})
  })

  it('보낸 편지 탭에서 편지를 열고 이미지로 저장한다', async () => {
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me?tab=sent')

    // 내가 쓴 편지만 보인다 (샘플 편지 중 피카츄 트리의 빛나 편지 하나)
    const list = await screen.findByRole('list', { name: '보낸 편지' })
    const items = within(list).getAllByRole('button')
    expect(items).toHaveLength(1)
    await userEvent.click(within(list).getByRole('button', { name: /피카츄에게 보낸 편지/ }))

    const dialog = await screen.findByRole('dialog', { name: '피카츄에게 보낸 편지' })
    expect(within(dialog).getByText('메리 크리스마스! 올해도 고마웠어.')).toHaveClass('select-text')
    await userEvent.click(screen.getByRole('button', { name: '이미지로 저장' }))

    const preview = await screen.findByRole('dialog', { name: '편지 이미지' })
    expect(
      await within(preview).findByRole('img', { name: '피카츄에게 보낸 편지 이미지' }),
    ).toHaveAttribute('src', 'blob:letter')
    const download = within(preview).getByRole('link', { name: '이미지 내려받기' })
    expect(download.getAttribute('download')).toMatch(/^pokeletter-sent-\d{8}-\d+\.png$/)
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

  it('PC는 공유를 지원해도 공유창 없이 파일로 내려받는다', async () => {
    const share = vi.fn()
    vi.stubGlobal('navigator', {
      userAgent: WINDOWS_CHROME,
      maxTouchPoints: 0,
      share,
      canShare: () => true,
    })
    try {
      await owner()
      localStorage.setItem('pokeletter:mock-revealed', 'true')
      renderRoute('/me?tab=sent')
      await userEvent.click(await screen.findByRole('button', { name: /피카츄에게 보낸 편지/ }))
      await userEvent.click(await screen.findByRole('button', { name: '이미지로 저장' }))
      const download = await screen.findByRole('link', { name: '이미지 내려받기' })
      expect(download).toHaveAttribute('href', 'blob:letter')
      expect(download.getAttribute('download')).toMatch(/\.png$/)
      expect(screen.queryByText(/공유창/)).not.toBeInTheDocument()
      expect(share).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('모바일은 내려받기에서 기기 공유창으로 PNG를 넘기고 취소 시 미리보기를 유지한다', async () => {
    const share = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('cancel', 'AbortError'))
      .mockRejectedValueOnce(new Error('failed'))
    vi.stubGlobal('navigator', {
      userAgent: IPHONE_SAFARI,
      maxTouchPoints: 5,
      share,
      canShare: () => true,
    })
    try {
      await owner()
      localStorage.setItem('pokeletter:mock-revealed', 'true')
      renderRoute('/me?tab=sent')
      await userEvent.click(await screen.findByRole('button', { name: /피카츄에게 보낸 편지/ }))
      await userEvent.click(await screen.findByRole('button', { name: '이미지로 저장' }))
      expect(await screen.findByText(/공유창에서 이미지 저장/)).toBeInTheDocument()
      const download = await screen.findByRole('button', { name: '이미지 내려받기' })
      await userEvent.click(download)
      expect(share).toHaveBeenCalledWith({
        files: [expect.objectContaining({ type: 'image/png' })],
      })
      expect(download).toBeEnabled()
      await userEvent.click(download)
      expect(await screen.findByRole('link', { name: '이미지 내려받기' })).toHaveAttribute(
        'href',
        'blob:letter',
      )
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('이미지를 만들지 못하면 알리고 다시 만들 수 있다', async () => {
    letterPng.mockRejectedValueOnce(new Error('PNG_FAILED'))
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me?tab=sent')
    await userEvent.click(await screen.findByRole('button', { name: /피카츄에게 보낸 편지/ }))
    await screen.findByRole('dialog', { name: '피카츄에게 보낸 편지' })
    await userEvent.click(screen.getByRole('button', { name: '이미지로 저장' }))

    const preview = await screen.findByRole('dialog', { name: '편지 이미지' })
    expect(await within(preview).findByRole('alert')).toHaveTextContent('이미지를 만들지 못했어요')
    await userEvent.click(within(preview).getByRole('button', { name: '다시 만들기' }))
    expect(await within(preview).findByRole('img')).toBeInTheDocument()
    expect(letterPng).toHaveBeenCalledTimes(2)
  })

  it('샘플 편지의 다음 쪽을 이어 붙이고 500자 편지를 닫아도 목록을 유지한다', async () => {
    await owner()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me?tab=sent')
    await screen.findByRole('list', { name: '보낸 편지' })
    await userEvent.click(screen.getByRole('button', { name: '샘플 편지' }))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(10))
    const list = screen.getByRole('list', { name: '보낸 편지' })
    fireEvent.scroll(list.parentElement!)
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(12))
    await userEvent.click(within(list).getByRole('button', { name: /피카츄에게 보낸 편지/ }))
    const letter = await screen.findByRole('dialog', { name: '피카츄에게 보낸 편지' })
    expect(letter.querySelector('.scroll-fog')?.textContent).toHaveLength(500)
    await userEvent.click(screen.getByRole('button', { name: '뒤로' }))
    expect(screen.getByRole('list', { name: '보낸 편지' })).toBe(list)
    expect(screen.getAllByRole('listitem')).toHaveLength(12)
  })
})
