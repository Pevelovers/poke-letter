import { screen, within } from '@testing-library/react'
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

/** 공개 후에는 포켓몬 답장이 앞쪽 페이지에 달려 있으므로 다음 쪽으로 넘긴다 (#114) */
async function openFriendMessagePage() {
  await userEvent.click(await screen.findByRole('button', { name: '다음 장식' }))
}

describe('공개 후 내 트리의 친구 메시지', () => {
  afterEach(() => vi.restoreAllMocks())

  it('장식을 누르면 포켓몬과 메시지를 보여 준다', async () => {
    await ownerWithMessage(false)
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    await openFriendMessagePage()
    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))

    const dialog = await screen.findByRole('dialog', { name: '이슬의 메시지' })
    expect(await within(dialog).findByText('메리 크리스마스, 올해도 고마웠어!')).toBeInTheDocument()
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
    expect(within(dialog).getByText('이로치')).toBeInTheDocument()
  })

  it('공개 전에는 눌러도 열리지 않는다', async () => {
    await ownerWithMessage(false)
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '이슬의 장식' }))

    expect(await screen.findByText('12월 25일에 열려요')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
