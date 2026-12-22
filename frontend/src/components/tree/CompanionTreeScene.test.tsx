import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { strings } from '@/config/strings'
import { CompanionTreeScene } from './CompanionTreeScene'

it('트리 옆 포켓몬을 누르면 해당 포켓몬의 대사가 나오고 다시 누르면 바뀐다', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(
    <CompanionTreeScene
      now={new Date()}
      companions={[
        { key: 25, name: '피카츄', imageUrl: '/25.png' },
        { key: 7, name: '꼬부기', imageUrl: '/7.png' },
      ]}
    />,
  )
  const dialog = () => screen.getByTestId('typed-text').parentElement
  expect(dialog()).toHaveTextContent('')
  await userEvent.click(screen.getByRole('button', { name: '피카츄 점프시키기' }))
  expect(dialog()).toHaveTextContent(strings.pokemonTree.idleLines[1]('피카츄'))
  await userEvent.click(screen.getByRole('button', { name: '꼬부기 점프시키기' }))
  expect(dialog()).toHaveTextContent(strings.pokemonTree.idleLines[0]('꼬부기'))
  vi.restoreAllMocks()
})
