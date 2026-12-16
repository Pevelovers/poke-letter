import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { resetMockState } from '@/api/mock/db'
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
    // 공개 전에는 볼을 눌러도 열리지 않아 버튼이 아니다. 공개 후에는 볼이 눌리는 버튼이 된다 (디데이 표시는 없앴다, #234)
    await screen.findByLabelText('이슬의 장식')
    expect(screen.queryByRole('button', { name: '이슬의 장식' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '12/25로' }))
    expect(await screen.findByRole('button', { name: '이슬의 장식' })).toBeInTheDocument()
    expect(screen.getByText(/임시 시각 12\. 25\. 00:00/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '오늘로' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: '이슬의 장식' })).not.toBeInTheDocument(),
    )
  })

  it('"+3시간"을 누르면 3시간 구간이 넘어가 같은 포켓몬에게 다시 보낼 수 있다', async () => {
    await loginWithNickname()
    renderRoute('/pokemon/7/write')

    await userEvent.type(await screen.findByLabelText('편지'), '안녕')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    await screen.findByRole('heading', { name: '꼬부기에게 편지를 보냈어요' })

    await userEvent.click(screen.getByRole('link', { name: '꼬부기 트리 보기' }))
    expect(await screen.findByRole('button', { name: '꼬부기에게 편지 쓰기' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: '+3시간' }))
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

  it('"샘플 편지"를 누르면 편지가 없던 목에 샘플 편지가 채워진다 (#240)', async () => {
    // 앱의 목처럼 편지가 없는 상태에서 시작한다
    resetMockState()
    renderRoute('/t/demoTree01')
    await screen.findByRole('link', { name: '메시지 남기기' })
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: '샘플 편지' }))

    await waitFor(() => expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(10))
  })
})

describe('샘플 편지 날짜 (#260)', () => {
  afterEach(() => useDevClock.getState().setOffset(0))

  it('개발 화면의 샘플은 날짜를 앞당겨, 방금 끝난 3시간 구간에 걸리지 않고 랜딩이 10개를 꽉 채워 단다', async () => {
    // 테스트 시계(12/17 12시)에서 32시간 앞서 12/16 04시로 간다. 이때 방금 끝난 구간(12/15 18~24시)에
    // 날짜를 앞당기지 않은 샘플의 피카츄 편지가 걸려, 랜딩이 그 구간의 1통만 달았다
    // 12/15 22시: 방금 끝난 구간(18~21시)에는 피카츄 18시 편지 1통만 있다
    useDevClock.getState().setOffset(-38 * 3_600_000)
    resetMockState()
    renderRoute('/')
    await userEvent.click(await screen.findByRole('button', { name: '샘플 편지' }))

    await screen.findByRole('img', { name: '피카츄' })
    await waitFor(() => expect(screen.getAllByRole('img', { name: /볼$/ })).toHaveLength(10))
  })

  it('날짜를 앞당기지 않으면 그 구간의 편지 수만 달린다 (앞당기는 이유)', async () => {
    // 12/15 22시: 방금 끝난 구간(18~21시)에는 피카츄 18시 편지 1통만 있다
    useDevClock.getState().setOffset(-38 * 3_600_000)
    // 테스트 준비 코드가 채운 날짜 그대로의 샘플
    renderRoute('/')

    await screen.findByRole('img', { name: '피카츄' })
    await waitFor(() => expect(screen.getAllByRole('img', { name: /볼$/ })).toHaveLength(1))
  })
})
