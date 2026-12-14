import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import { useDevClock } from '@/lib/dev-clock'
import { renderRoute } from '@/test/render'

/** 목에서 카카오로 로그인하고 닉네임(트리)을 정한다 */
async function loginWithNickname() {
  mockLogin('kakao')
  await client.apiRequest('/trees', { method: 'POST', body: { nickname: '지우' } })
}

describe('임시 시계 (목 모드 테스트 도구)', () => {
  afterEach(() => useDevClock.getState().setOffset(0))

  it('"12/25로"를 누르면 공개 후 화면으로 바뀌고, "오늘로"로 되돌아온다', async () => {
    renderRoute('/t/demoTree01')
    expect(await screen.findByText(/12월 25일에 열려요 · D-/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '12/25로' }))
    expect(await screen.findByText('메시지가 열렸어요!')).toBeInTheDocument()
    expect(screen.getByText(/임시 시각 12\. 25\. 00:00/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '오늘로' }))
    expect(await screen.findByText(/12월 25일에 열려요 · D-/)).toBeInTheDocument()
  })

  it('"+6시간"을 누르면 6시간 구간이 넘어가 같은 포켓몬에게 다시 보낼 수 있다', async () => {
    await loginWithNickname()
    renderRoute('/pokemon/7/write')

    await userEvent.type(await screen.findByLabelText('편지'), '안녕')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    await screen.findByRole('heading', { name: '꼬부기에게 편지를 보냈어요' })

    await userEvent.click(screen.getByRole('link', { name: '꼬부기 트리 보기' }))
    expect(await screen.findByRole('button', { name: '꼬부기에게 편지 쓰기' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: '+6시간' }))
    await waitFor(() =>
      expect(screen.getByRole('link', { name: '꼬부기에게 편지 쓰기' })).toBeInTheDocument(),
    )
  })

  it('새로 열면(새로고침) 오늘 시각이다', async () => {
    renderRoute('/')
    const toolbar = await screen.findByRole('toolbar')
    expect(useDevClock.getState().offsetMs).toBe(0)
    expect(within(toolbar).queryByText(/임시 시각/)).not.toBeInTheDocument()
  })
})
