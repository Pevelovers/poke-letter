import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { loadMockState, saveMockState } from '@/api/mock/db'
import { mockLogin } from '@/api/mock/handlers'
import type { CreateTreeResponse, TreeResponse } from '@/api/types'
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

function privacyEvents() {
  return (window.dataLayer ?? [])
    .filter(({ event }) => event === 'privacy_prompt_view' || event === 'privacy_change')
    .map(({ event, place, pick }) => ({ event, place, pick }))
}

describe('내 트리의 포켓몬 답장', () => {
  beforeEach(() => {
    window.dataLayer = []
  })
  afterEach(() => vi.restoreAllMocks())

  it.each([false, true])(
    '트리를 당기면 공개 후에만 API 호출 없이 포켓몬을 다시 뽑는다 (공개 %s)',
    async (revealed) => {
      await ownerWithFriendMessage()
      if (revealed) localStorage.setItem('pokeletter:mock-revealed', 'true')
      saveMockState({ ...loadMockState(), openedReplies: { 25: '2026-12-25T00:00:00+09:00' } })
      const request = vi.spyOn(client, 'apiRequest')
      renderRoute('/me')
      const walker = () => screen.getByRole('button', { name: '피카츄 점프시키기' })
      const first = await screen.findByRole('button', { name: '피카츄 점프시키기' })
      const dialog = screen.getByTestId('typed-text').parentElement!
      expect(dialog.textContent).toBe(
        revealed
          ? '화면을 아래로 당겨보자\n색이 다른 포켓몬을 만나보자!'
          : '마음을 전하세요\n친구에게, 모험을 함께한 동료에게',
      )
      await userEvent.click(first)
      const line = screen.getByTestId('typed-text').parentElement?.textContent
      expect(line).toContain('피카츄')
      const scene = screen.getByTestId('tree-scene')
      request.mockClear()
      function pull(x: number, y: number, cancel = false) {
        fireEvent.touchStart(scene, { touches: [{ clientX: 0, clientY: 0 }] })
        const allowed = fireEvent.touchMove(scene, {
          touches: [{ clientX: x, clientY: y }],
          cancelable: true,
        })
        if (cancel) fireEvent.touchCancel(scene)
        else fireEvent.touchEnd(scene)
        return allowed
      }
      expect(pull(120, 80)).toBe(true)
      expect(pull(0, -80)).toBe(true)
      pull(0, 40)
      pull(0, 100, true)
      expect(walker()).toBe(first)
      const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
      expect(pull(0, 100)).toBe(!revealed)
      const second = walker()
      expect(second === first).toBe(!revealed)
      clock.mockReturnValue(1299)
      pull(0, 100)
      expect(walker()).toBe(second)
      clock.mockReturnValue(1300)
      pull(0, 100)
      expect(walker() === second).toBe(!revealed)
      clock.mockRestore()
      expect(screen.getByTestId('tree-scene')).toBe(scene)
      expect(screen.getByTestId('typed-text').parentElement?.textContent).toBe(line)
      expect(request).not.toHaveBeenCalled()
    },
  )

  it('공개 전에는 답장이 없다', async () => {
    await ownerWithFriendMessage()
    renderRoute('/me')

    expect(await screen.findByLabelText('이슬의 장식')).toBeInTheDocument()
    expect(screen.queryByLabelText(/피카츄의 장식/)).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '편지 종류' })).not.toBeInTheDocument()
    expect(screen.queryByText(/포켓몬 답장|포켓몬 트리 구경하기/)).not.toBeInTheDocument()
  })

  it('안 읽은 답장을 먼저 보여 주고 키보드로 친구 편지와 전환한다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')

    expect(await screen.findByLabelText('피카츄의 장식 (새 답장)')).toBeInTheDocument()
    expect(screen.queryByText(/트리에 달렸어요/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/이슬의 장식/)).not.toBeInTheDocument()
    const replies = screen.getByRole('button', { name: '포켓몬 답장', pressed: true })
    expect(replies).toHaveAccessibleDescription('새 답장')
    expect(screen.getByRole('link', { name: '포켓몬 트리 구경하기' })).toHaveAttribute(
      'href',
      '/pokemon',
    )
    const friends = screen.getByRole('button', { name: '친구 편지', pressed: false })
    friends.focus()
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByLabelText('이슬의 장식')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '포켓몬 트리 구경하기' })).not.toBeInTheDocument()
    await userEvent.tab()
    expect(replies).toHaveFocus()
    await userEvent.keyboard(' ')
    expect(await screen.findByLabelText(/피카츄의 장식/)).toBeInTheDocument()
  })

  it('공개 후에도 답장이 없으면 기존 친구 편지 화면만 보인다', async () => {
    await ownerWithFriendMessage()
    saveMockState({ ...loadMockState(), publicLetters: [] })
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await screen.findByLabelText('이슬의 장식')
    expect(screen.queryByRole('group', { name: '편지 종류' })).not.toBeInTheDocument()
    expect(screen.queryByText(/포켓몬 답장|포켓몬 트리 구경하기/)).not.toBeInTheDocument()
  })

  it.each([
    { opened: true, ready: true },
    { opened: false, ready: false },
    { opened: false, ready: undefined },
  ])('열 수 있는 새 답장이 없으면 친구 편지를 먼저 표시한다 %o', async ({ opened, ready }) => {
    const treeId = await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      const response = await original(path, options)
      if (path !== '/trees/' + treeId) return response
      const tree = response as TreeResponse
      return { ...tree, replies: tree.replies?.map((reply) => ({ ...reply, opened, ready })) }
    })
    renderRoute('/me')
    await screen.findByLabelText('이슬의 장식')
    const replies = screen.getByRole('button', { name: '포켓몬 답장', pressed: false })
    expect(replies).not.toHaveAccessibleDescription()
    await userEvent.click(replies)
    expect(await screen.findByLabelText(/피카츄의 장식/)).toBeInTheDocument()
  })

  it('친구 편지가 없어도 양쪽으로 오갈 수 있다', async () => {
    mockLogin('kakao')
    await client.apiRequest('/trees', { method: 'POST', body: { nickname: '지우' } })
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await userEvent.click(await screen.findByRole('button', { name: '친구 편지' }))
    expect(screen.getByRole('list', { name: '장식' })).toBeEmptyDOMElement()
    await userEvent.click(screen.getByRole('button', { name: '포켓몬 답장' }))
    await screen.findByLabelText(/피카츄의 장식/)
  })

  it('친구 편지와 답장을 각각 열 개씩 나누고 보던 쪽을 유지한다', async () => {
    const id = await ownerWithFriendMessage()
    const state = loadMockState()
    const tree = state.trees[id]
    const sample = state.publicLetters!.find((letter) => letter.mine)!
    const messages = Array.from({ length: 11 }, (_, i) => ({
      ...tree.messages[0],
      messageId: i + 1,
      nickname: '친구' + i,
    }))
    const publicLetters = [1, 4, 6, 7, 16, 25, 26, 37, 52, 54, 94].map((dexNo, i) => ({
      ...sample,
      dexNo,
      letterId: i + 1,
    }))
    saveMockState({
      ...state,
      trees: { ...state.trees, [id]: { ...tree, messages } },
      publicLetters,
    })
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    const next = () => userEvent.click(screen.getByRole('button', { name: '다음 장식' }))
    const count = () =>
      within(screen.getByRole('list', { name: '장식' })).getAllByRole('listitem').length
    await screen.findByLabelText(/이상해씨의 장식/)
    expect(count()).toBe(10)
    await next()
    expect(count()).toBe(1)
    await userEvent.click(screen.getByRole('button', { name: '친구 편지' }))
    expect(count()).toBe(10)
    await next()
    await screen.findByLabelText('친구0의 장식')
    expect(count()).toBe(1)
    await userEvent.click(screen.getByRole('button', { name: '포켓몬 답장' }))
    expect(screen.getByLabelText(/팬텀의 장식/)).toBeInTheDocument()
    expect(count()).toBe(1)
    await userEvent.click(screen.getByRole('button', { name: '친구 편지' }))
    expect(await screen.findByLabelText('친구0의 장식')).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: '이미지로 저장' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: /삭제/ })).not.toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await userEvent.click(await screen.findByRole('button', { name: '나만 보기' }))
    await waitFor(() => expect(loadMockState().pokemonLettersPrivate?.kakao).toBe(true))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '피카츄의 장식' })).toBeInTheDocument(),
    )
    expect(
      screen.getByRole('button', { name: '포켓몬 답장', pressed: true }),
    ).not.toHaveAccessibleDescription()
  })

  it('답장 아래 저장과 뒤로만 표시하고 뒤로 가면 탭을 복원한다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await userEvent.click(await screen.findByLabelText(/피카츄의 장식/))
    await screen.findByRole('button', { name: '이미지로 저장' })
    expect(
      screen.getByText(
        (_, el) => el?.tagName === 'P' && el.textContent === '딜리버드가 편지를 건네줬다!',
      ),
    ).toBeInTheDocument()
    const actions = document.querySelector('.letter-actions')!
    expect(actions.querySelectorAll('button')).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: '뒤로' }))
    expect(screen.queryByRole('dialog', { name: '피카츄의 답장' })).not.toBeInTheDocument()
    expect(actions).toBeEmptyDOMElement()
    await userEvent.click(await screen.findByRole('button', { name: '나만 보기' }))
    expect(
      await screen.findByRole('button', { name: '포켓몬 답장', pressed: true }),
    ).toBeInTheDocument()
  })

  async function readAndClose() {
    await userEvent.click(await screen.findByLabelText(/피카츄의 장식/))
    await screen.findByText(/지우, 편지 고마워!/)
    await userEvent.keyboard('{Escape}')
  }

  it.each([
    ['보여 주기', 'public'],
    ['나만 보기', 'private'],
    ['닫기', 'dismiss'],
  ])('첫 답장을 닫고 %s 선택을 한 번만 저장하고 기록한다', async (choice, pick) => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await readAndClose()
    const title = await screen.findByText('포켓몬에게 쓴 편지를 다른 사람에게도 보여줄까요?')
    expect(title.textContent).toBe('포켓몬에게 쓴 편지를\n다른 사람에게도 보여줄까요?')
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      /^포켓몬에게 쓴 편지를 모두 누구나 읽을 수 있어요\./,
    )
    if (choice !== '닫기') {
      await userEvent.click(screen.getByRole('button', { name: choice }))
    }
    if (choice === '보여 주기') {
      expect(await screen.findByRole('link', { name: '피카츄 트리 보러 가기' })).toHaveAttribute(
        'href',
        '/pokemon/25',
      )
    }
    if (choice !== '나만 보기') await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(loadMockState().pokemonLettersPrivate?.kakao).toBe(choice !== '보여 주기'),
    )
    await readAndClose()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(privacyEvents()).toEqual([
      { event: 'privacy_prompt_view' },
      { event: 'privacy_change', place: 'prompt', pick },
    ])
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
    expect(privacyEvents()).toEqual([
      { event: 'privacy_change', place: 'settings', pick: 'public' },
      { event: 'privacy_change', place: 'settings', pick: 'private' },
    ])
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
    expect(privacyEvents()).toEqual([
      { event: 'privacy_prompt_view' },
      { event: 'privacy_prompt_view' },
    ])
  })

  it('저장 중 다시 눌러도 성공한 뒤에 한 번만 기록한다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/me')
    await readAndClose()
    const button = await screen.findByRole('button', { name: '보여 주기' })
    let finishSave!: () => void
    const pending = new Promise((resolve) => {
      finishSave = () => resolve({ pokemonLettersPrivate: false })
    })
    vi.spyOn(client, 'apiRequest').mockReturnValueOnce(pending)
    await userEvent.click(button)
    expect(button).toBeDisabled()
    await userEvent.click(button)
    await userEvent.keyboard('{Escape}')
    expect(privacyEvents()).toEqual([{ event: 'privacy_prompt_view' }])
    finishSave()
    await screen.findByRole('link', { name: '피카츄 트리 보러 가기' })
    expect(privacyEvents()).toEqual([
      { event: 'privacy_prompt_view' },
      { event: 'privacy_change', place: 'prompt', pick: 'public' },
    ])
  })

  it.each([false, true])(
    '쓰는 중에는 읽지 않고 다음에 열 때 다시 확인한다 (목록 뒤 변경 %s)',
    async (changed) => {
      await ownerWithFriendMessage()
      localStorage.setItem('pokeletter:mock-revealed', 'true')
      window.dataLayer = []
      const spy = vi.spyOn(client, 'apiRequest')
      const pending = (dexNos: number[]) =>
        saveMockState({ ...loadMockState(), pendingReplies: dexNos })
      if (!changed) pending([25])
      renderRoute('/me')
      if (changed) {
        await screen.findByLabelText(/피카츄의 장식/)
        pending([25])
      } else {
        await userEvent.click(await screen.findByRole('button', { name: '포켓몬 답장' }))
      }
      await userEvent.click(await screen.findByLabelText(/피카츄의 장식/))
      await screen.findByText('답장을 쓰는 중이야. 조금만 기다려 줘!')
      expect(screen.queryByRole('button', { name: '이미지로 저장' })).not.toBeInTheDocument()
      expect(screen.getByRole('dialog', { name: '피카츄의 답장' })).toBeInTheDocument()
      expect(spy.mock.calls.filter(([path]) => path.endsWith('/open'))).toHaveLength(
        changed ? 1 : 0,
      )
      expect(loadMockState().openedReplies?.[25]).toBeUndefined()
      expect(window.dataLayer.some((entry) => entry.event === 'reveal_open')).toBe(false)
      pending([])
      await userEvent.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      await userEvent.click(await screen.findByLabelText('피카츄의 장식 (새 답장)'))
      await screen.findByText(/지우, 편지 고마워!/)
      await userEvent.keyboard('{Escape}')
      expect(await screen.findByText('보여 주기')).toBeInTheDocument()
    },
  )

  it('닫았다 다시 읽은 답장은 열기 요청을 반복하지 않는다', async () => {
    await ownerWithFriendMessage()
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    const spy = vi.spyOn(client, 'apiRequest')
    renderRoute('/me')
    await readAndClose()
    await userEvent.click(await screen.findByRole('button', { name: '나만 보기' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(await screen.findByLabelText(/피카츄의 장식/))
    expect(await screen.findByText(/지우, 편지 고마워!/)).toBeInTheDocument()
    expect(spy.mock.calls.filter(([path]) => path.endsWith('/open'))).toHaveLength(1)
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
