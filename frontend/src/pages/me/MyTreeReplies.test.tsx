import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { loadMockState } from '@/api/mock/db'
import { mockLogin } from '@/api/mock/handlers'
import type { CreateTreeResponse } from '@/api/types'
import { renderRoute } from '@/test/render'

/** 카카오로 로그인해 트리를 만들고 친구 메시지 하나를 받아 둔다. 목의 고정 데이터에 내 공용 편지(피카츄)가 있다 */
async function ownerWithFriendMessage() {
  mockLogin('kakao')
  const tree = await client.apiRequest<CreateTreeResponse>('/trees', {
    method: 'POST',
    body: { nickname: '지우' },
  })
  await client.apiRequest(`/trees/${tree.treeId}/messages`, {
    method: 'POST',
    body: {
      nickname: '이슬',
      content: '메리 크리스마스',
      characterId: 1,
      shiny: false,
      ballId: 4,
      allowMasking: false,
    },
  })
  return tree.treeId
}

describe('내 트리의 포켓몬 답장', () => {
  afterEach(() => vi.restoreAllMocks())

  it('공개 전에는 답장이 없다', async () => {
    await ownerWithFriendMessage()
    renderRoute('/me')

    expect(await screen.findByLabelText('이슬의 장식')).toBeInTheDocument()
    expect(screen.queryByLabelText(/피카츄의 장식/)).not.toBeInTheDocument()
  })

  it('공개 후에는 답장을 앞쪽 페이지에 달고, 친구 메시지는 다음 페이지에 단다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    expect(await screen.findByLabelText('피카츄의 장식 (새 답장)')).toBeInTheDocument()
    expect(screen.getByText(/포켓몬 답장 1통이 트리에 달렸어요/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/이슬의 장식/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '다음 장식' }))
    expect(await screen.findByLabelText('이슬의 장식')).toBeInTheDocument()
  })

  it('답장 장식을 누르면 답장을 열고, 연 뒤에는 새 답장 표시가 사라진다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '피카츄의 장식 (새 답장)' }))
    const dialog = await screen.findByRole('dialog', { name: '피카츄의 답장' })
    const reply = within(dialog).getByText(/지우, 편지 고마워!/)
    expect(reply).toBeInTheDocument()
    expect(reply).toHaveClass('select-text')
    expect(within(dialog).queryByRole('button', { name: /삭제/ })).not.toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await userEvent.click(await screen.findByRole('button', { name: '나만 보기' }))
    await waitFor(() => expect(loadMockState().pokemonLettersPrivate?.kakao).toBe(true))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '피카츄의 장식' })).toBeInTheDocument(),
    )
  })

  async function readAndClose() {
    await userEvent.click(await screen.findByLabelText(/피카츄의 장식/))
    await screen.findByText(/지우, 편지 고마워!/)
    await userEvent.keyboard('{Escape}')
  }

  it.each(['보여 주기', '닫기'])('첫 답장을 닫고 %s 선택을 한 번만 저장한다', async (choice) => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await readAndClose()
    const title = await screen.findByText('포켓몬에게 쓴 편지를 다른 사람에게도 보여줄까요?')
    expect(title.textContent).toBe('포켓몬에게 쓴 편지를\n다른 사람에게도 보여줄까요?')
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      /^포켓몬에게 쓴 편지를 모두 누구나 읽을 수 있어요\./,
    )
    if (choice === '보여 주기') {
      await userEvent.click(screen.getByRole('button', { name: choice }))
      expect(await screen.findByRole('link', { name: '피카츄 트리 보러 가기' })).toHaveAttribute(
        'href',
        '/pokemon/25',
      )
    }
    await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(loadMockState().pokemonLettersPrivate?.kakao).toBe(choice === '닫기'),
    )
    await readAndClose()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each([false, true])('관리에서 선택하면 다시 묻지 않는다 (공개 후 %s)', async (after) => {
    await ownerWithFriendMessage()
    if (after) localStorage.setItem('pokeletter:mock-revealed', 'true')
    const spy = vi.spyOn(client, 'apiRequest')
    renderRoute('/me')
    await userEvent.click(await screen.findByText('내 트리 관리'))
    const toggle = await screen.findByRole('switch', { name: '포켓몬에게 쓴 편지를 나만 보기' })
    expect(toggle).toBeChecked()
    expect(toggle).toHaveAccessibleDescription('포켓몬에게 쓴 편지는 나만 읽을 수 있어요.')
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle).not.toBeChecked())
    expect(toggle).toHaveAccessibleDescription(
      (after ? '' : '12월 25일부터 ') + '포켓몬 트리를 찾아온 누구나 읽을 수 있어요.',
    )
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle).toBeChecked())
    expect(spy.mock.calls.filter(([path]) => path === '/me')).toHaveLength(1)
    await userEvent.keyboard('{Escape}')
    if (after) await readAndClose()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('명시적 선택 실패는 알리고 닫기 실패는 다음 답장에서 다시 묻는다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/me/settings' ? Promise.reject(new Error('offline')) : original(path, options),
    )
    renderRoute('/me')
    await readAndClose()
    await userEvent.click(await screen.findByText('보여 주기'))
    expect(await screen.findByRole('alert')).toHaveTextContent('설정을 저장하지 못했어요')
    expect(screen.getByText('나만 보기')).toBeEnabled()
    await userEvent.keyboard('{Escape}')
    await readAndClose()
    expect(await screen.findByText('보여 주기')).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('답장을 불러오지 못하면 닫아도 묻지 않는다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path.includes('/replies/') ? Promise.reject(new Error('offline')) : original(path, options),
    )
    renderRoute('/me')
    await userEvent.click(await screen.findByLabelText(/피카츄의 장식/))
    await screen.findByText(/답장을 열지 못했어요/)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(loadMockState().pokemonLettersPrivate).toBeUndefined()
  })

  it('이전 서버 응답이면 스위치를 막고 묻지 않는다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      const data = await original(path, options)
      if (path === '/me')
        return {
          ...(data as object),
          pokemonLettersPrivate: undefined,
          pokemonLettersAsked: undefined,
        }
      return data
    })
    renderRoute('/me')
    await readAndClose()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(await screen.findByText('내 트리 관리'))
    expect(
      await screen.findByRole('switch', { name: '포켓몬에게 쓴 편지를 나만 보기' }),
    ).toBeDisabled()
  })

  it('방문자 화면에는 답장이 없다', async () => {
    const treeId = await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    mockLogin('naver')
    renderRoute(`/t/${treeId}`)

    expect(await screen.findByLabelText(/이슬의 장식/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/피카츄의 장식/)).not.toBeInTheDocument()
  })
})
