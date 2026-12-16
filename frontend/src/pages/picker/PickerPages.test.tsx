import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderRoute } from '@/test/render'
import { useDraftStore } from '@/stores/messageDraft'

const TREE = '/t/demoTree01/write'

/** crypto.getRandomValues가 차례로 돌려줄 값. 다 쓰면 실제 난수로 돌아간다 */
function mockRandomValues(values: number[]) {
  const original = crypto.getRandomValues.bind(crypto)
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    if (values.length === 0) return original(array)
    ;(array as Uint32Array)[0] = values.shift()!
    return array
  })
}

afterEach(() => vi.restoreAllMocks())

/** 작성 화면에서 선택 칸을 눌러 선택기를 펼친다 */
async function openPicker(label: '포켓몬' | '장식 볼') {
  const rendered = renderRoute(TREE)
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${label}`) }))
  await screen.findByRole('region', { name: label })
  return rendered
}

describe('포켓몬 선택기', () => {
  it('검색하기 전에는 아무 포켓몬도 보여 주지 않는다', async () => {
    await openPicker('포켓몬')

    const panel = screen.getByRole('region', { name: '포켓몬' })
    expect(within(panel).getByLabelText('포켓몬 이름 검색')).toHaveValue('')
    expect(within(panel).queryByRole('button', { name: /No\./ })).not.toBeInTheDocument()
    expect(await within(panel).findByText('0마리')).toBeInTheDocument()
  })

  it('초성으로 찾아 누르면 확인 창이 뜨고, 예를 누르면 작성 화면에 반영된다', async () => {
    const { router } = await openPicker('포켓몬')

    await waitFor(() =>
      expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBeTruthy(),
    )
    // 화면을 열 때의 자동 선택이 끝난 뒤에 난수를 정한다
    mockRandomValues([1]) // 이로치 꽝
    await userEvent.type(await screen.findByLabelText('포켓몬 이름 검색'), 'ㅍㅋㅊ')
    expect(await screen.findByText('1마리')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /피카츄/ }))

    const dialog = await screen.findByRole('alertdialog', { name: '이 아이를 맡길까?' })
    expect(within(dialog).getByText('피카츄')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: '예' }))

    // 확인 창이 닫히고 작성 화면으로 이동하는 중에는 "피카츄"가 닫히는 창에도 남아 있다.
    // 한 번 찾은 요소를 확인하면 그 요소가 지워질 때 실패하므로, 이동이 끝나기를 기다리며 매번 다시 찾는다 (#226)
    await waitFor(() => expect(router.state.location.pathname).toBe(TREE))
    await waitFor(() => expect(screen.getByText('피카츄')).toBeInTheDocument())
    expect(useDraftStore.getState().drafts.demoTree01).toMatchObject({
      characterId: 2500,
      shiny: false,
    })
  })

  it('확인 창에서 아니오를 누르면 선택하지 않고 선택기에 남는다', async () => {
    mockRandomValues([1])
    const { router } = await openPicker('포켓몬')

    await waitFor(() =>
      expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBeTruthy(),
    )
    const before = useDraftStore.getState().drafts.demoTree01?.characterId

    await userEvent.type(screen.getByLabelText('포켓몬 이름 검색'), '파이리')
    await userEvent.click(await screen.findByRole('button', { name: /^파이리/ }))
    await userEvent.click(await screen.findByRole('button', { name: '아니오' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe(TREE)
    expect(screen.getByRole('region', { name: '포켓몬' })).toBeInTheDocument()
    // 열 때 자동으로 채워진 값 그대로다
    expect(useDraftStore.getState().drafts.demoTree01?.characterId).toBe(before)
  })

  it('선택기에는 랜덤 버튼이 없다. 랜덤은 작성 화면에서 한다 (#236)', async () => {
    await openPicker('포켓몬')

    await screen.findByLabelText('포켓몬 이름 검색')
    const panel = screen.getByRole('region', { name: '포켓몬' })
    expect(within(panel).queryByRole('button', { name: /랜덤/ })).not.toBeInTheDocument()
  })

  it('세대와 타입 필터를 함께 쓴다', async () => {
    await openPicker('포켓몬')

    const generations = await screen.findByRole('group', { name: '세대' })
    await userEvent.click(within(generations).getByRole('button', { name: '1세대' }))
    const types = screen.getByRole('group', { name: '타입' })
    await userEvent.click(within(types).getByRole('button', { name: '얼음' }))

    expect(await screen.findByText('3마리')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '필터 초기화' }))
    expect(await screen.findByText('0마리')).toBeInTheDocument()
  })

  it('찾는 포켓몬이 없으면 안내한다', async () => {
    await openPicker('포켓몬')

    await userEvent.type(await screen.findByLabelText('포켓몬 이름 검색'), '디지몬')

    expect(await screen.findByText(/찾는 포켓몬이 없어요/)).toBeInTheDocument()
  })
})

describe('선택기 접기', () => {
  it('선택 칸을 다시 누르면 접힌다', async () => {
    await openPicker('장식 볼')

    await userEvent.click(screen.getByRole('button', { name: /^장식 볼/, expanded: true }))

    expect(screen.queryByRole('region', { name: '장식 볼' })).not.toBeInTheDocument()
  })

  it('랜덤 버튼을 누르면 접힌다', async () => {
    await openPicker('장식 볼')

    const random = screen.getByRole('button', { name: '볼을 랜덤으로 고르기' })
    await waitFor(() => expect(random).toBeEnabled())
    await userEvent.click(random)

    expect(screen.queryByRole('region', { name: '장식 볼' })).not.toBeInTheDocument()
  })

  it('검색 칸에서 Enter를 눌러도 편지를 보내지 않는다', async () => {
    useDraftStore.getState().update('demoTree01', { nickname: '이슬', content: '안녕' })
    const { router } = await openPicker('포켓몬')

    await userEvent.type(screen.getByLabelText('포켓몬 이름 검색'), '피카츄{Enter}')

    expect(router.state.location.pathname).toBe(TREE)
    expect(useDraftStore.getState().drafts.demoTree01?.content).toBe('안녕')
  })
})

describe('볼 선택기', () => {
  it('38종 중 고른 볼이 눌린 상태이고, 고르면 작성 화면에 반영된다', async () => {
    useDraftStore.getState().update('demoTree01', { ballId: 4 })
    const { router } = await openPicker('장식 볼')

    expect(
      await screen.findByRole('button', { name: '몬스터볼', pressed: true }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(37)
    await userEvent.click(screen.getByRole('button', { name: '프리미어볼' }))

    expect(router.state.location.pathname).toBe(TREE)
    expect(await screen.findByText('프리미어볼')).toBeInTheDocument()
  })
})
