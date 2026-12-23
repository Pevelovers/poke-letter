import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { renderRoute } from '@/test/render'

describe('MyTreePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('관리 창에서 탈퇴와 편지 수 공개 설정을 관리한다', async () => {
    await client.apiRequest('/trees', { method: 'POST', body: { nickname: '지우' } })
    renderRoute('/me')
    await userEvent.click(await screen.findByRole('button', { name: '내 트리 관리' }))
    const toggle = await screen.findByRole('switch', { name: '트리 비공개' })
    expect(screen.getByRole('dialog', { name: '내 트리 관리' })).toHaveAccessibleDescription(
      '편지 수와 보낸 사람 이름을 숨길 수 있어요.',
    )
    expect(toggle).not.toBeChecked()
    expect(screen.getByRole('button', { name: '탈퇴하기' })).toBeInTheDocument()
    await waitFor(() => expect(toggle).toBeEnabled())
    const effect = document.getElementById(toggle.getAttribute('aria-describedby')!)
    expect(effect).toHaveClass('whitespace-pre-line')
    const visible =
      '방문자에게 장식볼과 보낸 사람 이름이 보여요.\n12월 25일부터는 맡긴 포켓몬도 볼 수 있어요.\n편지 내용은 나만 읽을 수 있어요.'
    expect(effect?.textContent).toBe(visible)
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle).toBeChecked())
    expect(effect?.textContent).toBe(
      '방문자에게는 무작위 장식볼 10개만 보여요.\n보낸 사람 이름과 맡긴 포켓몬은 숨겨져요.\n12월 25일 이후에도 그대로 유지돼요.',
    )
    await waitFor(() => expect(toggle).toBeEnabled())
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle).not.toBeChecked())
    expect(effect?.textContent).toBe(visible)
  })

  it('설정 저장이 실패하면 공개 상태를 유지하고 재시도할 수 있다', async () => {
    await client.apiRequest('/trees', { method: 'POST', body: { nickname: '지우' } })
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      options?.method === 'PATCH' ? Promise.reject(new Error('offline')) : original(path, options),
    )
    renderRoute('/me')
    await userEvent.click(await screen.findByRole('button', { name: '내 트리 관리' }))
    const toggle = await screen.findByRole('switch', { name: '트리 비공개' })
    await waitFor(() => expect(toggle).toBeEnabled())
    await userEvent.click(toggle)
    expect(await screen.findByRole('alert')).toHaveTextContent('설정을 저장하지 못했어요')
    expect(toggle).not.toBeChecked()
    expect(toggle).toBeEnabled()
  })

  it('트리가 없으면 닉네임을 받아 트리를 만들고 공유 버튼을 보여 준다', async () => {
    renderRoute('/me')

    const input = await screen.findByLabelText('닉네임')
    await userEvent.type(input, '지우')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    await userEvent.click(screen.getByRole('button', { name: /의 트리 만들기/ }))

    expect(await screen.findByRole('heading', { name: '지우의 트리' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '공유하기' })).toBeInTheDocument()
    // 장식 수 문구는 없앴다. 트리 장식은 목록으로 확인한다 (#234)
    expect(screen.queryByText(/장식 \d+개/)).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: '장식' })).queryAllByRole('listitem'),
    ).toHaveLength(0)
  })

  it('닉네임을 확인해야 트리 만들기 버튼이 켜지고, 고치면 다시 꺼진다', async () => {
    renderRoute('/me')

    const input = await screen.findByLabelText('닉네임')
    expect(screen.getByRole('button', { name: '확인' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '트리 만들기' })).toBeDisabled()

    await userEvent.type(input, '지우')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    expect(screen.getByRole('button', { name: '지우의 트리 만들기' })).toBeEnabled()

    await userEvent.type(input, '개')
    expect(screen.getByRole('button', { name: '트리 만들기' })).toBeDisabled()
  })

  it('첫 로그인에서 개인정보 처리방침을 확인하지 않으면 트리 만들기 버튼이 꺼져 있다', async () => {
    renderRoute('/me')

    await userEvent.type(await screen.findByLabelText('닉네임'), '지우')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    // 확인하면 문구는 바뀌지만, 체크하기 전에는 꺼져 있다
    expect(screen.getByRole('button', { name: '지우의 트리 만들기' })).toBeDisabled()

    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    expect(screen.getByRole('button', { name: '지우의 트리 만들기' })).toBeEnabled()
  })

  it('처리방침 보기를 누르면 화면 이동 없이 본문을 보여 준다', async () => {
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '보기' }))

    expect(await screen.findByRole('dialog', { name: '개인정보 처리방침' })).toBeInTheDocument()
    expect(screen.getByText(/2027년 3월 31일까지 보관하고, 4월 1일 0시/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/me')
  })

  it('트리 만들기를 빠르게 두 번 눌러도 요청은 한 번만 나간다', async () => {
    const original = client.apiRequest
    const spy = vi
      .spyOn(client, 'apiRequest')
      .mockImplementation((path, options) => original(path, options))
    renderRoute('/me')

    await userEvent.type(await screen.findByLabelText('닉네임'), '지우')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    await userEvent.dblClick(screen.getByRole('button', { name: '지우의 트리 만들기' }))

    await screen.findByRole('heading', { name: '지우의 트리' })
    expect(
      spy.mock.calls.filter(([path, options]) => path === '/trees' && options?.method === 'POST'),
    ).toHaveLength(1)
  })

  it('닉네임은 10자까지만 입력된다', async () => {
    renderRoute('/me')

    const input = await screen.findByLabelText('닉네임')
    await userEvent.type(input, '가'.repeat(15))

    expect(input).toHaveValue('가'.repeat(10))
    expect(screen.getByText('10/10')).toBeInTheDocument()
  })

  it('닉네임이 거절되면 안내를 보여 주고 입력한 닉네임은 남긴다', async () => {
    renderRoute('/me')
    const input = await screen.findByLabelText('닉네임')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/trees'
        ? Promise.reject(
            new ApiError(400, { code: 'INAPPROPRIATE_NICKNAME', message: '사용할 수 없는 표현' }),
          )
        : original(path, options),
    )

    await userEvent.type(input, '나쁜 닉네임')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    await userEvent.click(screen.getByRole('button', { name: /의 트리 만들기/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('사용할 수 없는 표현이 있어요')
    expect(input).toHaveValue('나쁜 닉네임')
  })

  it('1/31 이후 트리를 만들려고 하면 대화상자에 더이상 만들 수 없다고 안내한다 (F-OPS-10)', async () => {
    renderRoute('/me')
    const input = await screen.findByLabelText('닉네임')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/trees'
        ? Promise.reject(
            new ApiError(403, {
              code: 'TREE_CREATION_CLOSED',
              message: '새 트리는 만들 수 없어요.',
            }),
          )
        : original(path, options),
    )

    await userEvent.type(input, '늦은지우')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    await userEvent.click(screen.getByRole('button', { name: /의 트리 만들기/ }))

    await waitFor(() =>
      expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
        '더이상 트리를 만들 수 없는 듯하다...',
      ),
    )
    // 입력 칸 아래에 따로 안내하지 않고, 더 입력할 수 없게 입력 칸을 숨긴다
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('닉네임')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '탈퇴하기' })).toBeInTheDocument()
  })

  it('1/31 이후 트리가 없으면 처음부터 대화상자로 안내하고 입력 칸은 숨기되 탈퇴는 남긴다 (F-OPS-10)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-31T00:00:00+09:00'))
    try {
      renderRoute('/me')

      expect(await screen.findByRole('button', { name: '탈퇴하기' })).toBeInTheDocument()
      expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
        '더이상 트리를 만들 수 없는 듯하다...',
      )
      expect(screen.queryByLabelText('닉네임')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /트리 만들기/ })).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('탈퇴 확인 창에서 취소하면 아무것도 바뀌지 않는다', async () => {
    const spy = vi.spyOn(client, 'apiRequest')
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '탈퇴하기' }))
    expect(await screen.findByRole('alertdialog', { name: '정말 탈퇴할까요?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '취소' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(spy).not.toHaveBeenCalledWith('/me', expect.objectContaining({ method: 'DELETE' }))
    expect(router.state.location.pathname).toBe('/me')
  })

  it('탈퇴 확인 창은 바깥 영역을 눌러도 닫힌다', async () => {
    renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '탈퇴하기' }))
    await screen.findByRole('alertdialog')
    await userEvent.click(document.querySelector('[data-slot="alert-dialog-overlay"]')!)

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('탈퇴하면 최근 로그인 기록을 지우고 랜딩으로 간다', async () => {
    localStorage.setItem('pokeletter:lastLoginProvider', 'kakao')
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '탈퇴하기' }))
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: '탈퇴하기' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(localStorage.getItem('pokeletter:lastLoginProvider')).toBeNull()
  })

  it('탈퇴에 실패하면 안내를 보여 주고 화면을 그대로 둔다', async () => {
    localStorage.setItem('pokeletter:lastLoginProvider', 'kakao')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/me' && options?.method === 'DELETE'
        ? Promise.reject(new Error('network'))
        : original(path, options),
    )
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '탈퇴하기' }))
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: '탈퇴하기' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('탈퇴하지 못했어요')
    expect(router.state.location.pathname).toBe('/me')
    expect(localStorage.getItem('pokeletter:lastLoginProvider')).toBe('kakao')
  })

  it('탈퇴 유예 중 다시 로그인하면 탈퇴 취소를 알린다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/me' && !options?.method
        ? original<object>(path, options).then((me) => ({ ...me, withdrawalCancelled: true }))
        : original(path, options),
    )
    renderRoute('/me')

    expect(await screen.findByText(/탈퇴 신청이 취소되었어요/)).toBeInTheDocument()
  })

  it('로그아웃하면 랜딩으로 돌아간다', async () => {
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '로그아웃' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
