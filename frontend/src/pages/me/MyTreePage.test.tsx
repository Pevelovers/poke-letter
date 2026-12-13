import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { renderRoute } from '@/test/render'

describe('MyTreePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('트리가 없으면 닉네임을 받아 트리를 만들고 공유 버튼을 보여 준다', async () => {
    renderRoute('/me')

    const input = await screen.findByLabelText('닉네임을 정해 주세요')
    await userEvent.type(input, '지우')
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    await userEvent.click(screen.getByRole('button', { name: '트리 만들기' }))

    expect(await screen.findByRole('heading', { name: '지우 의 트리' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '공유하기' })).toBeInTheDocument()
    expect(screen.getByText('장식 0개')).toBeInTheDocument()
  })

  it('첫 로그인에서 개인정보 처리방침을 확인하지 않으면 트리를 만들지 않는다', async () => {
    renderRoute('/me')

    await userEvent.type(await screen.findByLabelText('닉네임을 정해 주세요'), '지우')
    await userEvent.click(screen.getByRole('button', { name: '트리 만들기' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('개인정보 처리방침을 확인해 주세요.')
    expect(screen.queryByRole('heading', { name: '지우 의 트리' })).not.toBeInTheDocument()
  })

  it('처리방침 보기를 누르면 화면 이동 없이 본문을 보여 준다', async () => {
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '보기' }))

    expect(await screen.findByRole('dialog', { name: '개인정보 처리방침' })).toBeInTheDocument()
    expect(screen.getByText(/2027년 3월 23일까지 보관/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/me')
  })

  it('닉네임은 10자까지만 입력된다', async () => {
    renderRoute('/me')

    const input = await screen.findByLabelText('닉네임을 정해 주세요')
    await userEvent.type(input, '가'.repeat(15))

    expect(input).toHaveValue('가'.repeat(10))
    expect(screen.getByText('10/10')).toBeInTheDocument()
  })

  it('닉네임이 거절되면 안내를 보여 주고 입력한 닉네임은 남긴다', async () => {
    renderRoute('/me')
    const input = await screen.findByLabelText('닉네임을 정해 주세요')
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/trees'
        ? Promise.reject(
            new ApiError(400, { code: 'INAPPROPRIATE_NICKNAME', message: '사용할 수 없는 표현' }),
          )
        : original(path, options),
    )

    await userEvent.type(input, '나쁜 닉네임')
    await userEvent.click(screen.getByRole('checkbox', { name: /개인정보 처리방침을 확인했어요/ }))
    await userEvent.click(screen.getByRole('button', { name: '트리 만들기' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('사용할 수 없는 표현이 있어요')
    expect(input).toHaveValue('나쁜 닉네임')
  })

  it('로그아웃하면 랜딩으로 돌아간다', async () => {
    const { router } = renderRoute('/me')

    await userEvent.click(await screen.findByRole('button', { name: '로그아웃' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
