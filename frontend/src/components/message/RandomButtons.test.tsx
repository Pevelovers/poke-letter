import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import { renderRoute } from '@/test/render'
import { publicDraftKey, useDraftStore } from '@/stores/messageDraft'
import { useUniteDraftStore } from '@/stores/uniteDraft'

/** crypto.getRandomValues가 차례로 돌려줄 값. 다 쓰면 실제 난수로 돌아간다 */
function mockRandomValues(values: number[]) {
  const original = crypto.getRandomValues.bind(crypto)
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    if (values.length === 0) return original(array)
    ;(array as Uint32Array)[0] = values.shift()!
    return array
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  useUniteDraftStore.getState().clear()
  sessionStorage.clear()
})

describe('작성 화면의 랜덤 버튼 (#236)', () => {
  it('친구 편지: 포켓몬 랜덤은 확인 창에서 "예"를 눌러야 적용되고, 이로치가 당첨될 수 있다', async () => {
    renderRoute('/t/demoTree01/write')
    const button = await screen.findByRole('button', { name: '전체 포켓몬 중 랜덤으로 고르기' })
    await vi.waitFor(() => expect(button).toBeEnabled())
    // 화면을 열 때의 자동 선택이 끝난 뒤의 값
    await vi.waitFor(() =>
      expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBeTruthy(),
    )
    const initial = useDraftStore.getState().drafts.demoTree01?.characterId
    // 첫 난수: 전체 54마리 중 0번(이상해씨), 둘째 난수: 50으로 나눠 0 → 이로치
    mockRandomValues([0, 0])

    await userEvent.click(button)

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('색이 다른 이상해씨')).toBeInTheDocument()
    // 확인 전에는 고른 것이 아니다
    expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBe(initial)
    await userEvent.click(within(dialog).getByRole('button', { name: '예' }))

    expect(await screen.findByText('색이 다른 이상해씨')).toBeInTheDocument()
    expect(useDraftStore.getState().drafts.demoTree01).toMatchObject({
      characterId: 100,
      shiny: true,
    })
  })

  it('친구 편지: 포켓몬 랜덤에서 "아니오"를 누르면 아무것도 바뀌지 않는다', async () => {
    renderRoute('/t/demoTree01/write')
    const button = await screen.findByRole('button', { name: '전체 포켓몬 중 랜덤으로 고르기' })
    await vi.waitFor(() => expect(button).toBeEnabled())

    await vi.waitFor(() =>
      expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBeTruthy(),
    )
    const initial = useDraftStore.getState().drafts.demoTree01?.characterId

    await userEvent.click(button)
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: '아니오' }),
    )

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBe(initial)
  })

  it('친구 편지: 볼 랜덤은 확인 없이 바로 적용한다', async () => {
    renderRoute('/t/demoTree01/write')
    const button = await screen.findByRole('button', { name: '볼을 랜덤으로 고르기' })
    await vi.waitFor(() => expect(button).toBeEnabled())
    // 화면을 열 때 무작위로 채운 볼이 우연히 겹치지 않게 첫 번째 볼(몬스터볼)로 정해 둔다
    await vi.waitFor(() => expect(useDraftStore.getState().drafts.demoTree01?.ballId).toBeTruthy())
    useDraftStore.getState().update('demoTree01', { ballId: 4 })
    const before = 4
    // 볼이 하나가 아니므로, 지금 볼과 다른 볼이 나올 때까지 난수를 지정한다
    mockRandomValues([5])

    await userEvent.click(button)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    const after = useDraftStore.getState().drafts.demoTree01?.ballId
    expect(after).toBeDefined()
    expect(after).not.toBe(before)
  })

  it('포켓몬 편지: 볼 랜덤만 있고, 바로 적용한다', async () => {
    mockLogin('kakao')
    await client.apiRequest('/trees', { method: 'POST', body: { nickname: '지우' } })
    renderRoute('/pokemon/7/write')

    const button = await screen.findByRole('button', { name: '볼을 랜덤으로 고르기' })
    await vi.waitFor(() => expect(button).toBeEnabled())
    expect(screen.queryByRole('button', { name: '전체 포켓몬 중 랜덤으로 고르기' })).toBeNull()
    mockRandomValues([5])

    await userEvent.click(button)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(useDraftStore.getState().drafts[publicDraftKey(7)]?.ballId).toBeDefined()
  })

  it('유나이트 편지: 포켓몬 랜덤은 확인 창 없이 바로 고른다', async () => {
    renderRoute('/unite-tree/write')
    const button = await screen.findByRole('button', { name: '전체 포켓몬 중 랜덤으로 고르기' })
    await vi.waitFor(() => expect(button).toBeEnabled())
    // 화면을 열면 이미 하나가 골라져 있다
    await vi.waitFor(() =>
      expect(useUniteDraftStore.getState().draft.uniteCharacterId).not.toBeNull(),
    )

    await userEvent.click(button)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(useUniteDraftStore.getState().draft.uniteCharacterId).not.toBeNull()
  })
})
