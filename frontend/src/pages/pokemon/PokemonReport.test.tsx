import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import { renderRoute } from '@/test/render'

async function openFirstLetter() {
  const [first] = await screen.findAllByRole('button', { name: /의 장식/ })
  await userEvent.click(first)
  return screen.findByRole('dialog')
}

/** 신고 확인 창에서 "신고하기"를 누른다 */
async function confirmReport() {
  const confirm = await screen.findByRole('alertdialog', { name: '이 편지를 신고할까요?' })
  await userEvent.click(within(confirm).getByRole('button', { name: '신고하기' }))
}

describe('공용 편지 신고', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('공개 전에도 닉네임만 보고 신고하고, 다시 신고해도 "신고했어요"를 보여 준다', async () => {
    mockLogin('kakao')
    const spy = vi.spyOn(client, 'apiRequest')
    renderRoute('/pokemon/4')

    const dialog = await openFirstLetter()
    for (let count = 1; count <= 2; count += 1) {
      await userEvent.click(within(dialog).getByRole('button', { name: '신고하기' }))
      await confirmReport()
      expect(await within(dialog).findByRole('status')).toHaveTextContent('신고했어요')
      const reports = spy.mock.calls.filter(([path]) =>
        /^\/public-letters\/\d+\/reports$/.test(path),
      )
      expect(reports).toHaveLength(count)
    }
  })

  it('확인 창에서 취소하면 신고하지 않는다', async () => {
    mockLogin('kakao')
    const spy = vi.spyOn(client, 'apiRequest')
    renderRoute('/pokemon/4')

    const dialog = await openFirstLetter()
    await userEvent.click(within(dialog).getByRole('button', { name: '신고하기' }))
    const confirm = await screen.findByRole('alertdialog')
    await userEvent.click(within(confirm).getByRole('button', { name: '취소' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(spy).not.toHaveBeenCalledWith(expect.stringContaining('/reports'), expect.anything())
    expect(within(dialog).queryByRole('status')).not.toBeInTheDocument()
  })

  it('공개 후 편지 창에서도 신고할 수 있다 (자기 편지 포함)', async () => {
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    mockLogin('kakao')
    renderRoute('/pokemon/4')

    const dialog = await openFirstLetter()
    expect(await within(dialog).findByText('메리 크리스마스! 올해도 고마웠어.')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: '신고하기' }))
    await confirmReport()

    expect(await within(dialog).findByRole('status')).toHaveTextContent('신고했어요')
  })

  it('비로그인이면 로그인으로 안내하고, 마친 뒤 이 트리로 돌아올 주소를 적어 둔다', async () => {
    const { router } = renderRoute('/pokemon/4')

    const dialog = await openFirstLetter()
    await userEvent.click(within(dialog).getByRole('button', { name: '신고하기' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(sessionStorage.getItem('pokeletter:returnTo')).toBe('/pokemon/4')
  })

  it('이미 가려진 편지면 안내하고, 실패하면 다시 시도하라고 안내한다', async () => {
    mockLogin('kakao')
    const original = client.apiRequest
    let status = 404
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path.endsWith('/reports')
        ? Promise.reject(new ApiError(status, { code: 'LETTER_NOT_FOUND', message: '없음' }))
        : original(path, options),
    )
    renderRoute('/pokemon/4')

    const dialog = await openFirstLetter()
    await userEvent.click(within(dialog).getByRole('button', { name: '신고하기' }))
    await confirmReport()
    expect(await screen.findByRole('alert')).toHaveTextContent('이미 가려졌거나 없는 편지예요')

    status = 500
    const confirm = screen.getByRole('alertdialog')
    await userEvent.click(within(confirm).getByRole('button', { name: '신고하기' }))
    expect(await screen.findByText(/신고하지 못했어요/)).toBeInTheDocument()
  })
})
