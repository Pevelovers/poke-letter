import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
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
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '피카츄의 장식' })).toBeInTheDocument(),
    )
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
