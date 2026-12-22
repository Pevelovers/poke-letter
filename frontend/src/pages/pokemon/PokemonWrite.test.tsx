import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { treeQuery } from '@/api/queries'
import { strings } from '@/config/strings'
import { mockLogin } from '@/api/mock/handlers'
import type { PokemonTreeResponse, WritePublicLetterRequest } from '@/api/types'
import { renderRoute } from '@/test/render'

/** 목에서 카카오로 로그인하고 닉네임(트리)을 정한다 */
async function loginWithNickname() {
  mockLogin('kakao')
  await client.apiRequest('/trees', { method: 'POST', body: { nickname: '지우' } })
}

/** 트리 보기 응답의 me를 바꾼다 */
function patchQuota(patch: Partial<NonNullable<PokemonTreeResponse['me']>>) {
  const original = client.apiRequest
  return vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
    const response = await original(path, options)
    if (/^\/pokemon-trees\/\d+$/.test(path)) {
      const tree = response as PokemonTreeResponse
      return { ...tree, me: tree.me && { ...tree.me, ...patch } }
    }
    return response
  })
}

describe('포켓몬에게 편지 쓰기', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('트리에서 남은 통수를 숨기고 마감 후에는 쓰기 버튼으로 대화상자만 바꾼다', async () => {
    await loginWithNickname()
    const { router } = renderRoute('/pokemon/7')
    await screen.findByRole('link', { name: /에게 편지 쓰기/ })
    expect(screen.queryByText(/이번 시간대에/)).not.toBeInTheDocument()
    vi.setSystemTime(new Date('2027-01-31T00:00:00+09:00'))
    await userEvent.click(
      await screen.findByRole('button', { name: /에게 편지 쓰기/ }, { timeout: 2500 }),
    )
    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
      '더이상 편지를 보낼 수 없는 듯하다...',
    )
    expect(router.state.location.pathname).toBe('/pokemon/7')
  })

  it('마감 후 작성 주소로 들어오면 로그인 전에 포켓몬 트리로 돌아간다', async () => {
    vi.setSystemTime(new Date('2027-01-31T00:00:00+09:00'))
    const { router } = renderRoute('/pokemon/7/write')
    await waitFor(() => expect(router.state.location.pathname).toBe('/pokemon/7'))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('비로그인이면 로그인으로 보내고, 로그인 뒤 돌아올 화면을 적어 둔다', async () => {
    const { router } = renderRoute('/pokemon/7/write')

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(sessionStorage.getItem('pokeletter:returnTo')).toBe('/pokemon/7/write')
  })

  it('로그인 뒤 내 트리 화면에 오면 적어 둔 쓰기 화면으로 돌아간다', async () => {
    await loginWithNickname()
    sessionStorage.setItem('pokeletter:returnTo', '/pokemon/7/write')
    const { router } = renderRoute('/me')

    await waitFor(() => expect(router.state.location.pathname).toBe('/pokemon/7/write'))
    expect(sessionStorage.getItem('pokeletter:returnTo')).toBeNull()
  })

  it('닉네임이 없는 계정은 닉네임(트리 만들기)부터 정하게 한다', async () => {
    mockLogin('kakao')
    const { router } = renderRoute('/pokemon/7/write')

    await waitFor(() => expect(router.state.location.pathname).toBe('/me'))
    expect(sessionStorage.getItem('pokeletter:returnTo')).toBe('/pokemon/7/write')
  })

  it('부제와 트리 장면을 보여 주고, 랜덤 버튼으로 볼을 고른다', async () => {
    await loginWithNickname()
    renderRoute('/pokemon/7/write')

    await screen.findByLabelText('편지')
    expect(screen.getByRole('banner')).toHaveTextContent('— 꼬부기의 트리')
    expect(screen.getByTestId('scene-background')).toBeInTheDocument()
    const random = screen.getByRole('button', { name: '볼을 랜덤으로 고르기' })
    await waitFor(() => expect(random).toBeEnabled())
  })

  it('공개 뒤 편지를 보내면 저장된 내 트리의 답장을 다시 받는다', async () => {
    await loginWithNickname()
    vi.setSystemTime(new Date('2026-12-25T12:00:00+09:00'))
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const { tree } = await client.apiRequest<{ tree: { treeId: string } }>('/me')
    const { queryClient } = renderRoute('/pokemon/7/write')
    const mine = { ...treeQuery(tree.treeId, 0), staleTime: 60_000 }
    await queryClient.fetchQuery(mine)
    await userEvent.type(await screen.findByLabelText('편지'), '꼬부기야 안녕')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    await screen.findByRole('heading', { name: '꼬부기에게 편지를 보냈어요' })
    expect(screen.queryByText(/답장이 .*트리에 도착했어요/)).not.toBeInTheDocument()
    expect((await queryClient.fetchQuery(mine)).replies).toContainEqual(
      expect.objectContaining({ dexNo: 7 }),
    )
  })

  it('보내면 완료 화면을 보여 주고, 같은 포켓몬에게는 다음 시간대까지 막는다', async () => {
    await loginWithNickname()
    const { router } = renderRoute('/pokemon/7/write')

    expect(await screen.findByText(/이번 시간대에 3\/3통 더 보낼 수 있어요/)).toBeInTheDocument()
    // 닉네임은 /me 응답에서 오고, 위의 한도 안내(트리 응답)보다 늦게 올 수 있다
    expect(await screen.findByText('보내는 사람: 지우')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('편지'), '꼬부기야 메리 크리스마스!')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))

    expect(
      await screen.findByRole('heading', { name: '꼬부기에게 편지를 보냈어요' }),
    ).toBeInTheDocument()
    // 답장이 온다는 것은 알리지 않는다 (서프라이즈)
    expect(screen.queryByText(/답장/)).not.toBeInTheDocument()

    // 제자리에서 계속 뛰고, 누르면 기뻐하는 대사로 바뀐다
    const walker = screen.getByRole('button', { name: '꼬부기 점프시키기' })
    expect(walker).toHaveClass('pokemon-jump-loop')
    await userEvent.click(walker)
    const cheers = strings.pokemonSent.cheerLines.map((line) => line('꼬부기'))
    expect(
      screen.getByText(
        (_, element) => element?.tagName === 'P' && cheers.includes(element.textContent ?? ''),
      ),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: '꼬부기 트리 보기' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/pokemon/7'))
    expect(
      await screen.findByText(/꼬부기에게는 (\d+시|자정)에 다시 보낼 수 있어요/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '꼬부기에게 편지 쓰기' })).toBeDisabled()
  })

  it('이번 시간대에 3통을 다 보냈으면 다시 보낼 시각을 알려 주고 보내기를 막는다', async () => {
    await loginWithNickname()
    patchQuota({ sentInWindow: 3, windowEndsAt: '2026-12-20T18:00:00+09:00' })
    renderRoute('/pokemon/7/write')

    expect(
      await screen.findByText('편지를 모두 보냈어요. 18시에 다시 보낼 수 있어요.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled()
  })

  it('답장이 이미 예약된 포켓몬이어도 알리지 않는다 (서프라이즈)', async () => {
    await loginWithNickname()
    patchQuota({ replyReserved: true })
    renderRoute('/pokemon/7/write')

    expect(await screen.findByText(/이번 시간대에/)).toBeInTheDocument()
    expect(screen.queryByText(/답장/)).not.toBeInTheDocument()
  })

  it('욕설로 거절되면 고칠 때까지 다시 보내지 않고, 고치면 마스킹을 허용해 같은 요청 번호로 보낸다', async () => {
    await loginWithNickname()
    const original = client.apiRequest
    const requests: WritePublicLetterRequest[] = []
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) => {
      if (path === '/pokemon-trees/7/letters') {
        const request = options?.body as WritePublicLetterRequest
        requests.push(request)
        if (!request.allowMasking) {
          return Promise.reject(
            new ApiError(422, { code: 'INAPPROPRIATE_CONTENT', message: '부적절한 표현' }),
          )
        }
      }
      return original(path, options)
    })
    renderRoute('/pokemon/7/write')

    const content = await screen.findByLabelText('편지')
    await userEvent.type(content, '나쁜 말')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('전하기 어려운 표현이 있어요')

    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    expect(requests).toHaveLength(1)

    await userEvent.type(content, '!')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    await screen.findByRole('heading', { name: '꼬부기에게 편지를 보냈어요' })
    expect(requests).toHaveLength(2)
    expect(requests[1].allowMasking).toBe(true)
    expect(requests[1].requestId).toBe(requests[0].requestId)
  })

  it('서버가 한도 초과로 거절하면 한도를 다시 받아 이유를 보여 준다', async () => {
    await loginWithNickname()
    const original = client.apiRequest
    let limited = false
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      if (path === '/pokemon-trees/7/letters') {
        limited = true
        throw new ApiError(409, { code: 'LETTER_LIMIT', message: '한도' })
      }
      const response = await original(path, options)
      if (limited && path === '/pokemon-trees/7') {
        const tree = response as PokemonTreeResponse
        return { ...tree, me: tree.me && { ...tree.me, sentInWindow: 3 } }
      }
      return response
    })
    renderRoute('/pokemon/7/write')

    await userEvent.type(await screen.findByLabelText('편지'), '안녕')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))

    expect(await screen.findByText(/편지를 모두 보냈어요/)).toBeInTheDocument()
    expect(screen.getByLabelText('편지')).toHaveValue('안녕')
  })
})
