import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { strings } from '@/config/strings'
import { CompanionTreeScene } from './CompanionTreeScene'

it('트리 옆 포켓몬을 누르면 해당 포켓몬의 대사가 나오고 다시 누르면 바뀐다', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(
    <CompanionTreeScene
      defaultText={strings.landing.headline}
      now={new Date()}
      companions={[
        { key: 25, name: '피카츄', imageUrl: '/25.png' },
        { key: 7, name: '꼬부기', imageUrl: '/7.png' },
      ]}
    />,
  )
  const dialog = () => screen.getByTestId('typed-text').parentElement
  expect(dialog()?.textContent).toBe('마음을 전하세요\n친구에게, 모험을 함께한 동료에게')
  await userEvent.click(screen.getByRole('button', { name: '피카츄 점프시키기' }))
  expect(dialog()).toHaveTextContent(strings.pokemonTree.idleLines[1]('피카츄'))
  await userEvent.click(screen.getByRole('button', { name: '꼬부기 점프시키기' }))
  expect(dialog()).toHaveTextContent(strings.pokemonTree.idleLines[0]('꼬부기'))
  vi.restoreAllMocks()
})

it('마우스로 트리를 아래로 당기면 한 번만 재추첨하고 포켓몬 클릭은 발생하지 않는다', () => {
  const onPull = vi.fn()
  render(
    <CompanionTreeScene
      now={new Date()}
      onPull={onPull}
      defaultText="기본 대사"
      companions={[{ key: 7, name: '꼬부기', imageUrl: '/7.png' }]}
    />,
  )
  const target = screen.getByRole('button', { name: '꼬부기 점프시키기' })
  fireEvent.mouseDown(target, { button: 0, clientY: 80 })
  fireEvent.mouseMove(window, { clientY: 170 })
  fireEvent.mouseUp(window, { clientY: 170 })
  fireEvent.click(target, { detail: 1 })
  expect(onPull).toHaveBeenCalledTimes(1)
  expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent('기본 대사')
  fireEvent.mouseDown(target, { button: 0 })
  fireEvent.mouseUp(target)
  fireEvent.click(target, { detail: 1 })
  expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent('꼬부기')
})
