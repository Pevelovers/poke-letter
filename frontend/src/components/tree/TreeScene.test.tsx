import { act, fireEvent, render, screen } from '@testing-library/react'

import type { Decoration } from '@/api/types'

import { TreeScene } from './TreeScene'

const ball = (ballId: number, imageUrl: string) => ({ ballId, name: `볼${ballId}`, imageUrl })

function decoration(messageId: number, imageUrl: string): Decoration {
  return {
    messageId,
    nickname: `친구${messageId}`,
    ball: ball(messageId, imageUrl),
    shiny: false,
    character: null,
    createdAt: '2026-12-20T09:00:00+09:00',
  }
}

describe('TreeScene', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('출처마다 캔버스 크기가 다른 볼도 모두 같은 크기 칸에 그린다', () => {
    render(
      <TreeScene
        now={new Date('2026-12-20T12:00:00+09:00')}
        decorations={[
          decoration(1, 'https://img/items/poke-ball.png'),
          decoration(2, 'https://img/items/hisui-poke-ball.png'),
          decoration(3, 'https://img/items/strange-ball.png'),
        ]}
      />,
    )

    const sizes = ['볼1', '볼2', '볼3'].map((name) => {
      const image = screen.getByRole('img', { name })
      return [image.getAttribute('width'), image.style.width]
    })
    expect(new Set(sizes.map((size) => size.join()))).toEqual(new Set(['40,40px']))
  })

  it('걷는 포켓몬은 목적지까지 걸어가 무작위 시간 쉬고, 쉬는 동안은 걸음을 멈춘다', () => {
    vi.useFakeTimers({ now: new Date('2026-12-20T12:00:00+09:00') })
    // 첫 목적지 +55px(오른쪽), 쉬는 시간 최대(3초)
    vi.spyOn(Math, 'random').mockReturnValue(0.75).mockReturnValueOnce(0.75).mockReturnValueOnce(1)
    const { container } = render(
      <TreeScene
        now={new Date('2026-12-20T12:00:00+09:00')}
        decorations={[]}
        // 랜딩 트리 배율(0.5)이면 걷는 포켓몬은 기본 크기·속도다
        treeScale={0.5}
        walker={{ imageUrl: 'https://img/pokemon/25.png', name: '피카츄' }}
      />,
    )
    const walker = container.querySelector<HTMLElement>('.pokemon-walker')!
    const step = walker.querySelector('.relative')!

    act(() => vi.advanceTimersByTime(1000))
    // 오른쪽으로 걷는 중: 좌우 반전, 걸음 애니메이션
    expect(walker.style.transform).toMatch(/translateX\((2[0-9]|3[0-9])\.\dpx\) scaleX\(-1\)/)
    expect(step).toHaveClass('pokemon-hop')

    // 55px을 28px/초로 가면 약 2초 뒤 도착해 쉰다
    act(() => vi.advanceTimersByTime(1500))
    expect(walker.style.transform).toContain('translateX(55px)')
    expect(step).not.toHaveClass('pokemon-hop')
  })

  it('걷는 포켓몬은 트리가 랜딩보다 커진 만큼의 절반만 커지고 그만큼 빨리 걷는다 (#260)', () => {
    vi.useFakeTimers({ now: new Date('2026-12-20T12:00:00+09:00') })
    vi.spyOn(Math, 'random').mockReturnValue(0.75).mockReturnValueOnce(0.75).mockReturnValueOnce(1)
    const { container } = render(
      <TreeScene
        now={new Date('2026-12-20T12:00:00+09:00')}
        decorations={[]}
        treeScale={1}
        walker={{ imageUrl: 'https://img/pokemon/25.png', name: '피카츄' }}
      />,
    )
    const walker = container.querySelector<HTMLElement>('.pokemon-walker')!

    // 트리 배율 1은 랜딩(0.5)의 2배라 커진 폭(+1배)의 절반만 키워 포켓몬은 1.5배다
    expect((walker.firstElementChild as HTMLElement).style.transform).toBe('scale(1.5)')
    // 목적지가 +82.5px(랜딩 55px의 1.5배)이고 속도도 1.5배(42px/초)라 같은 시간에 도착한다
    act(() => vi.advanceTimersByTime(2500))
    expect(walker.style.transform).toContain('translateX(82.5px)')
  })

  it('랜딩 트리 배율에서는 포켓몬 크기를 바꾸지 않는다', () => {
    const { container } = render(
      <TreeScene
        now={new Date('2026-12-20T12:00:00+09:00')}
        decorations={[]}
        treeScale={0.5}
        walker={{ imageUrl: 'https://img/pokemon/25.png', name: '피카츄' }}
      />,
    )
    const walker = container.querySelector<HTMLElement>('.pokemon-walker')!
    expect((walker.firstElementChild as HTMLElement).style.transform).toBe('')
  })

  it('걷는 포켓몬을 누르면 점프하고, 0.5초 안에 다시 누르면 무시한다', () => {
    vi.useFakeTimers({ now: new Date('2026-12-20T12:00:00+09:00') })
    render(
      <TreeScene
        now={new Date('2026-12-20T12:00:00+09:00')}
        decorations={[]}
        walker={{ imageUrl: 'https://img/pokemon/25.png', name: '피카츄' }}
      />,
    )
    const jumpButton = () => screen.getByRole('button', { name: '피카츄 점프시키기' })

    fireEvent.click(jumpButton())
    expect(jumpButton()).toHaveClass('pokemon-jump')
    expect(jumpButton()).toHaveAttribute('data-jumps', '1')

    // 0.5초 안, 그리고 점프(0.9초)하는 동안에는 다시 뛰지 않는다
    act(() => vi.advanceTimersByTime(300))
    fireEvent.click(jumpButton())
    act(() => vi.advanceTimersByTime(300))
    fireEvent.click(jumpButton())
    expect(jumpButton()).toHaveAttribute('data-jumps', '1')

    // 점프가 끝나면 다시 뛸 수 있다
    act(() => vi.advanceTimersByTime(400))
    expect(jumpButton()).not.toHaveClass('pokemon-jump')
    fireEvent.click(jumpButton())
    expect(jumpButton()).toHaveAttribute('data-jumps', '2')
    vi.useRealTimers()
  })

  describe('트리 옆 포켓몬 (POL-CMP-06)', () => {
    const companions = [1, 2, 3].map((dexNo) => ({
      key: dexNo,
      imageUrl: `https://img/pokemon/${dexNo}.png`,
      name: `포켓몬${dexNo}`,
    }))

    it('이로치 포켓몬에만 반짝임을 표시한다', () => {
      render(
        <TreeScene
          now={new Date()}
          companions={[{ ...companions[0], shiny: true }, companions[1]]}
          onCompanionPress={() => {}}
        />,
      )
      const shiny = screen.getByRole('button', { name: '포켓몬1 점프시키기' })
      const regular = screen.getByRole('button', { name: '포켓몬2 점프시키기' })
      expect(shiny.closest('[data-shiny="true"]')).toBeInTheDocument()
      expect(regular.closest('[data-shiny="true"]')).toBeNull()
    })

    it('여러 마리가 겹치지 않게 나눠 서서 걷고, 누를 수 없다', () => {
      const { container } = render(
        <TreeScene
          now={new Date('2026-12-20T12:00:00+09:00')}
          decorations={[]}
          treeScale={0.5}
          companions={companions}
        />,
      )
      const list = screen.getByRole('list', { name: '트리 옆 포켓몬' })
      expect(list.querySelectorAll('img')).toHaveLength(3)
      expect(screen.getByRole('img', { name: '포켓몬2' })).toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()

      // 걷는 범위(±110px)의 왼쪽 끝, 가운데, 오른쪽 끝에서 시작한다
      const walkers = [...container.querySelectorAll<HTMLElement>('.pokemon-walker')]
      expect(walkers.map((walker) => walker.style.transform)).toEqual([
        expect.stringMatching(/^translateX\(-110(\.0)?px\)/),
        '',
        expect.stringMatching(/^translateX\(110(\.0)?px\)/),
      ])
    })

    it('동작 줄이기를 켜면 처음 자리에 서 있다', () => {
      vi.useFakeTimers({ now: new Date('2026-12-20T12:00:00+09:00') })
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
      const { container } = render(
        <TreeScene
          now={new Date('2026-12-20T12:00:00+09:00')}
          decorations={[]}
          treeScale={0.5}
          companions={companions}
        />,
      )
      const walkers = [...container.querySelectorAll<HTMLElement>('.pokemon-walker')]
      const before = walkers.map((walker) => walker.style.transform)

      act(() => vi.advanceTimersByTime(3000))
      expect(walkers.map((walker) => walker.style.transform)).toEqual(before)
      expect(container.querySelector('.pokemon-hop')).toBeNull()
    })
  })
})
