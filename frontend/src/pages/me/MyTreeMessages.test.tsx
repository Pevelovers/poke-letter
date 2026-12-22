import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import type { CreateTreeResponse } from '@/api/types'
import { renderRoute } from '@/test/render'

async function ownerWithMessage(shiny: boolean) {
  mockLogin('kakao')
  const tree = await client.apiRequest<CreateTreeResponse>('/trees', {
    method: 'POST',
    body: { nickname: '지우' },
  })
  await client.apiRequest(`/trees/${tree.treeId}/messages`, {
    method: 'POST',
    body: {
      nickname: '이슬',
      content: '메리 크리스마스, 올해도 고마웠어!',
      characterId: 1,
      shiny,
      ballId: 4,
      allowMasking: false,
    },
  })
}

async function openFriendMessagePage() {
  await userEvent.click(await screen.findByRole('button', { name: '친구 편지' }))
}

/** 트리에 달린 장식 수 (장식 수 문구는 없앴다, #234). 확인 창이 열려 있으면 뒤 화면이 가려져 hidden을 켠다 */
const decorationCount = () =>
  within(screen.getByRole('list', { name: '장식', hidden: true })).queryAllByRole('listitem', {
    hidden: true,
  }).length

describe('공개 후 내 트리의 친구 메시지', () => {
  afterEach(() => vi.restoreAllMocks())

  it('장식을 누르면 포켓몬과 메시지를 보여 준다', async () => {
    await ownerWithMessage(false)
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    await openFriendMessagePage()
    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))

    const dialog = await screen.findByRole('dialog', { name: '이슬의 편지' })
    const letter = await within(dialog).findByText('메리 크리스마스, 올해도 고마웠어!')
    expect(letter).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '이미지로 저장' })).toBeEnabled()
    // 편지 내용은 선택·복사할 수 있다 (화면의 다른 글자는 선택되지 않는다, #218)
    expect(letter).toHaveClass('select-text')
    expect(within(dialog).getByRole('img', { name: '이상해씨' })).toBeInTheDocument()
  })

  it('이로치면 이로치 이미지와 표시를 보여 준다', async () => {
    await ownerWithMessage(true)
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    await openFriendMessagePage()
    await userEvent.click(await screen.findByRole('button', { name: /이슬의 장식/ }))

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('img', { name: '이상해씨' })).toHaveAttribute(
      'src',
      expect.stringContaining('/shiny/'),
    )
    expect(within(dialog).getByText(/^색이 다른 /)).toBeInTheDocument()
  })

  it('공개 전에는 눌러도 내용을 열지 않고, 닉네임만 보고 지울 수 있는 창이 열린다', async () => {
    await ownerWithMessage(false)
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))

    const dialog = await screen.findByRole('dialog', { name: '이슬의 편지' })
    expect(within(dialog).getByText('12월 25일에 열려요')).toBeInTheDocument()
    expect(within(dialog).queryByText(/메리 크리스마스/)).not.toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '삭제하기' })).toBeInTheDocument()
  })
})

describe('받은 메시지 삭제', () => {
  afterEach(() => vi.restoreAllMocks())

  async function openDeleteConfirm() {
    const dialog = await screen.findByRole('dialog', { name: '이슬의 편지' })
    await userEvent.click(await within(dialog).findByRole('button', { name: '삭제하기' }))
    return screen.findByRole('alertdialog', { name: '이 편지를 삭제할까요?' })
  }

  it('공개 전에도 확인 창을 거쳐 삭제하면 장식과 메시지 수가 줄어든다', async () => {
    await ownerWithMessage(false)
    renderRoute('/me')
    await waitFor(() => expect(decorationCount()).toBe(1))

    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))
    const confirm = await openDeleteConfirm()
    expect(within(confirm).getByText('삭제하면 되돌릴 수 없어요.')).toBeInTheDocument()
    await userEvent.click(within(confirm).getByRole('button', { name: '삭제하기' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(decorationCount()).toBe(0))
    expect(screen.queryByRole('button', { name: '이슬의 장식' })).not.toBeInTheDocument()
  })

  it('공개 후 편지 창에서도 삭제할 수 있다', async () => {
    await ownerWithMessage(false)
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    await openFriendMessagePage()
    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))
    const dialog = await screen.findByRole('dialog', { name: '이슬의 편지' })
    expect(await within(dialog).findByText(/메리 크리스마스/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: '삭제하기' }))
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: '삭제하기' }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('button', { name: '이슬의 장식' })).not.toBeInTheDocument()
  })

  it('확인 창에서 취소하면 삭제하지 않는다', async () => {
    await ownerWithMessage(false)
    const spy = vi.spyOn(client, 'apiRequest')
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))
    const confirm = await openDeleteConfirm()
    await userEvent.click(within(confirm).getByRole('button', { name: '취소' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(spy.mock.calls.some(([, options]) => options?.method === 'DELETE')).toBe(false)
    expect(screen.getByRole('dialog', { name: '이슬의 편지' })).toBeInTheDocument()
  })

  it('삭제에 실패하면 안내를 보여 주고 메시지를 그대로 둔다', async () => {
    await ownerWithMessage(false)
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      options?.method === 'DELETE' ? Promise.reject(new Error('network')) : original(path, options),
    )
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))
    const confirm = await openDeleteConfirm()
    await userEvent.click(within(confirm).getByRole('button', { name: '삭제하기' }))

    expect(await within(confirm).findByRole('alert')).toHaveTextContent('삭제하지 못했어요')
    expect(decorationCount()).toBe(1)
  })

  it('포켓몬 답장에는 삭제 버튼이 없다', async () => {
    await ownerWithMessage(false)
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: /피카츄의 장식/ }))
    const dialog = await screen.findByRole('dialog', { name: '피카츄의 답장' })
    expect(within(dialog).queryByRole('button', { name: /삭제/ })).not.toBeInTheDocument()
  })
})
