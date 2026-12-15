import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import { useDraftStore } from '@/stores/messageDraft'
import { renderRoute } from '@/test/render'

const WRITE = '/t/demoTree01/write'

/** 목에서 카카오로 로그인하고 닉네임(트리)을 정한다 */
async function loginWithNickname(nickname = '지우') {
  mockLogin('kakao')
  await client.apiRequest('/trees', { method: 'POST', body: { nickname } })
}

afterEach(() => {
  useDraftStore.setState({ drafts: {} })
  sessionStorage.clear()
})

describe('친구 편지 닉네임 미리 채우기 (#257)', () => {
  it('로그인한 사람은 닉네임 칸이 계정 닉네임으로 채워져 있고 고칠 수 있다', async () => {
    await loginWithNickname('지우')
    renderRoute(WRITE)

    const input = await screen.findByLabelText('닉네임')
    await vi.waitFor(() => expect(input).toHaveValue('지우'))

    await userEvent.clear(input)
    await userEvent.type(input, '익명의 친구')
    expect(input).toHaveValue('익명의 친구')
  })

  it('로그인하지 않은 사람은 빈 칸이다', async () => {
    renderRoute(WRITE)

    const input = await screen.findByLabelText('닉네임')
    await screen.findByRole('button', { name: '보내기' })
    expect(input).toHaveValue('')
  })

  it('쓰던 닉네임이 있으면 덮어쓰지 않는다', async () => {
    await loginWithNickname('지우')
    useDraftStore.setState({
      drafts: {
        demoTree01: {
          ...useDraftStore.getState().drafts.demoTree01,
          nickname: '이슬',
          content: '',
          characterId: null,
          shiny: false,
          ballId: 4,
        },
      },
    })
    renderRoute(WRITE)

    const input = await screen.findByLabelText('닉네임')
    await vi.waitFor(() =>
      expect(useDraftStore.getState().drafts.demoTree01?.nicknamePrefilled).toBe(true),
    )
    expect(input).toHaveValue('이슬')
  })

  it('한 번 채운 뒤 지우면 다시 채우지 않는다. 화면을 나갔다 와도 마찬가지다', async () => {
    await loginWithNickname('지우')
    const first = renderRoute(WRITE)
    const input = await screen.findByLabelText('닉네임')
    await vi.waitFor(() => expect(input).toHaveValue('지우'))

    await userEvent.clear(input)
    expect(input).toHaveValue('')
    first.unmount()

    renderRoute(WRITE)
    const again = await screen.findByLabelText('닉네임')
    await screen.findByRole('button', { name: '보내기' })
    expect(again).toHaveValue('')
  })

  it('닉네임이 없는 계정(트리를 만들기 전)은 빈 칸이다', async () => {
    mockLogin('kakao')
    renderRoute(WRITE)

    const input = await screen.findByLabelText('닉네임')
    await screen.findByRole('button', { name: '보내기' })
    expect(input).toHaveValue('')
    expect(useDraftStore.getState().drafts.demoTree01?.nicknamePrefilled).toBeUndefined()
  })
})
