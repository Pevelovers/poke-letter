import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useDraftStore } from '@/stores/messageDraft'
import { renderRoute } from '@/test/render'

const WRITE = '/t/demoTree01/write'
const PIKACHU = 2500

/** crypto.getRandomValues가 차례로 돌려줄 값. 다 쓰면 실제 난수로 돌아간다 */
function mockRandomValues(values: number[]) {
  const original = crypto.getRandomValues.bind(crypto)
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    if (values.length === 0) return original(array)
    ;(array as Uint32Array)[0] = values.shift()!
    return array
  })
}

/** 포켓몬 선택 칸의 그림 주소 */
function pickedImage() {
  const row = screen.getByRole('button', { name: /^포켓몬/ })
  return row.querySelector('img')?.getAttribute('src')
}

function setDraft(shiny: boolean) {
  useDraftStore.getState().update('demoTree01', { characterId: PIKACHU, shiny, ballId: 4 })
}

describe('이로치를 고른 상태의 작성 화면', () => {
  afterEach(() => vi.restoreAllMocks())

  it('임시 저장한 이로치는 다시 열어도 이로치 그림과 "색이 다른" 이름으로 보인다', async () => {
    setDraft(true)
    renderRoute(WRITE)

    expect(await screen.findByText('색이 다른 피카츄')).toBeInTheDocument()
    expect(pickedImage()).toContain('/shiny/')
  })

  it('선택기에서 이로치가 당첨되면 확인 창과 선택 칸에 이로치 그림이 보인다', async () => {
    setDraft(false)
    renderRoute(WRITE)
    await userEvent.click(await screen.findByRole('button', { name: /^포켓몬/ }))
    await userEvent.type(await screen.findByLabelText('포켓몬 이름 검색'), '피카츄')
    mockRandomValues([0]) // 이로치 당첨
    await userEvent.click(await screen.findByRole('button', { name: /^피카츄 No/ }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByRole('img', { name: '피카츄' })).toHaveAttribute(
      'src',
      expect.stringContaining('/shiny/'),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: '예' }))

    await waitFor(() => expect(pickedImage()).toContain('/shiny/'))
    expect(screen.getByText('색이 다른 피카츄')).toBeInTheDocument()
  })

  it('확인 창은 바깥 영역을 누르면 닫히고 고른 것은 바뀌지 않는다', async () => {
    setDraft(true)
    renderRoute(WRITE)
    const random = await screen.findByRole('button', { name: '전체 포켓몬 중 랜덤으로 고르기' })
    await waitFor(() => expect(random).toBeEnabled())
    await userEvent.click(random)
    await screen.findByRole('alertdialog')

    await userEvent.click(document.querySelector('[data-slot="alert-dialog-overlay"]')!)

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(useDraftStore.getState().drafts.demoTree01).toMatchObject({
      characterId: PIKACHU,
      shiny: true,
    })
  })
})
