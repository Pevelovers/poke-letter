import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import type { TreeResponse } from '@/api/types'
import { strings } from '@/config/strings'
import { renderRoute } from '@/test/render'

describe('TreeViewPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('비공개 트리는 공개일 이후에도 이름과 열기, 페이지 없이 볼만 10개 보여 준다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) =>
      path.startsWith('/trees/')
        ? {
            treeId: 'demoTree01',
            ownerNickname: '지우',
            isOwner: false,
            hideMessageCount: true,
            revealed: true,
            full: false,
            companions: [],
            decorations: Array.from({ length: 10 }, () => ({
              ball: { ballId: 4, name: '몬스터볼', imageUrl: '/ball.png' },
            })),
          }
        : original(path, options),
    )
    renderRoute('/t/demoTree01')
    const list = within(await screen.findByRole('list', { name: '장식' }))
    expect(list.getAllByRole('img', { name: '몬스터볼' })).toHaveLength(10)
    expect(list.queryByRole('button')).toBeNull()
    expect(screen.queryByText(/undefined/)).toBeNull()
    expect(screen.queryByRole('button', { name: /다음/ })).toBeNull()
    expect(screen.getByRole('link', { name: '편지 남기기' })).toBeInTheDocument()
  })

  it('장식과 편지 남기기 버튼을 보여 주고, 제목·장식 수·디데이는 화면에 두지 않는다 (#234)', async () => {
    renderRoute('/t/demoTree01')

    // 화면 읽기용 제목만 남긴다 (sr-only)
    const title = await screen.findByRole('heading', { name: '지우의 트리' })
    expect(screen.getByRole('link', { name: '메인으로' })).toHaveAttribute('href', '/')
    expect(title).toHaveClass('sr-only')
    const ornaments = within(screen.getByRole('list', { name: '장식' })).getAllByRole('listitem')
    expect(within(ornaments[0]).getByLabelText('썰매의 장식')).toBeInTheDocument()
    expect(screen.queryByText(/장식 \d+개/)).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(10)
    expect(screen.getByRole('link', { name: '편지 남기기' })).toHaveAttribute(
      'href',
      '/t/demoTree01/write',
    )
    expect(screen.queryByText(/12월 25일에 열려요/)).not.toBeInTheDocument()
  })

  it('헤더 부제 자리에 트리 주인 닉네임을 보여 준다', async () => {
    renderRoute('/t/demoTree01')

    await screen.findByRole('heading', { name: '지우의 트리' })
    expect(screen.getByRole('banner')).toHaveTextContent('지우')
    expect(screen.getByRole('banner')).not.toHaveTextContent(strings.subtitle)
  })

  it('공개 전에는 볼만 달고, 이로치가 든 볼은 반짝인다', async () => {
    renderRoute('/t/demoTree01')
    await userEvent.click(await screen.findByRole('button', { name: '다음 장식' }))

    const shinyOrnament = await screen.findByLabelText('피카츄친구의 장식 (색이 다른 포켓몬)')
    expect(shinyOrnament.querySelector('[data-shiny="true"]')).not.toBeNull()
    expect(screen.getByLabelText('이슬의 장식').querySelector('[data-shiny="true"]')).toBeNull()
    expect(screen.queryByRole('img', { name: '이상해씨' })).not.toBeInTheDocument()
  })

  it('공개 후에도 볼을 달고, 볼을 누르면 포켓몬과 이름만 보여 준다 (내용 없음)', async () => {
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/t/demoTree01')
    await userEvent.click(await screen.findByRole('button', { name: '다음 장식' }))

    // 트리에는 포켓몬이 아니라 볼이 그대로 달려 있다
    expect((await screen.findAllByRole('img', { name: '몬스터볼' })).length).toBeGreaterThan(0)
    expect(screen.queryByRole('img', { name: '이상해씨' })).not.toBeInTheDocument()
    expect(
      screen
        .getByLabelText('피카츄친구의 장식 (색이 다른 포켓몬)')
        .querySelector('[data-shiny="true"]'),
    ).not.toBeNull()

    await userEvent.click(screen.getByLabelText('이슬의 장식'))
    const dialog = await screen.findByRole('dialog', { name: /이상해씨/ })
    expect(within(dialog).getByRole('img', { name: '이상해씨' })).toBeInTheDocument()
    expect(within(dialog).getByText('이슬님이 보낸 포켓몬')).toBeInTheDocument()
    expect(within(dialog).queryByText('메리 크리스마스!')).not.toBeInTheDocument()
  })

  it('이로치 볼을 누르면 이로치 이미지를 보여 준다', async () => {
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/t/demoTree01')
    await userEvent.click(await screen.findByRole('button', { name: '다음 장식' }))

    await userEvent.click(await screen.findByLabelText('피카츄친구의 장식 (색이 다른 포켓몬)'))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('img')).toHaveAttribute(
      'src',
      expect.stringContaining('/shiny/'),
    )
    expect(within(dialog).getByText(/색이 다른/)).toBeInTheDocument()
  })

  it('가득 찬 트리는 버튼 대신 안내를 보여 준다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      const response = await original(path, options)
      return path.startsWith('/trees/') ? { ...(response as TreeResponse), full: true } : response
    })

    renderRoute('/t/demoTree01')

    expect(await screen.findByText('이 트리는 장식이 가득 찼어요')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '편지 남기기' })).not.toBeInTheDocument()
  })

  it('1/31 이후에도 편지 남기기 버튼은 두고, 누르면 대화상자에 마감 안내를 보여 준다 (F-OPS-10)', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      const response = await original(path, options)
      return path.startsWith('/trees/')
        ? { ...(response as TreeResponse), acceptingLetters: false }
        : response
    })
    const { router } = renderRoute('/t/demoTree01')

    // 대화상자는 처음부터 있다. 누를 때 새로 생기지 않고 문구만 바뀐다
    const button = await screen.findByRole('button', { name: '편지 남기기' })
    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
      '마음을 전하세요 친구에게, 모험을 함께한 동료에게',
    )
    await userEvent.click(button)

    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
      strings.common.writingClosed,
    )
    expect(screen.queryByRole('link', { name: '편지 남기기' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/t/demoTree01')
  })

  it('없는 트리면 안내와 내 트리 만들기 버튼을 보여 준다', async () => {
    vi.spyOn(client, 'apiRequest').mockRejectedValue(
      new ApiError(404, { code: 'TREE_NOT_FOUND', message: '트리를 찾을 수 없어요.' }),
    )

    renderRoute('/t/noSuchTree')

    expect(
      await screen.findByRole('heading', { name: '트리를 찾을 수 없어요' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '내 트리 만들기' })).toBeInTheDocument()
  })
})
