import { render, screen, waitFor } from '@testing-library/react'

import { SceneBackground } from '@/components/layout/SceneBackground'
import { clearSceneZoomed, wasSceneZoomed } from '@/lib/scene-zoom-memory'
import { useSceneTreeScale } from '@/components/layout/scene-tree-fit'

function Probe() {
  return <p data-testid="scale">{String(useSceneTreeScale())}</p>
}

describe('SceneBackground treeZoom (#234)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearSceneZoomed()
  })

  it('줌인이 아니면 배경을 확대하지 않고 트리 배율도 알리지 않는다', () => {
    render(
      <SceneBackground>
        <Probe />
      </SceneBackground>,
    )

    const bg = screen.getByTestId('scene-background')
    expect(bg.style.transform).toBe('')
    expect(bg).not.toHaveAttribute('data-zoom')
    expect(screen.getByTestId('scale')).toHaveTextContent('undefined')
  })

  it('들어올 때 1배에서 시작해 랜딩 트리와의 비율만큼 확대한다. 상자 크기는 그대로다', async () => {
    render(
      <SceneBackground treeZoom>
        <Probe />
      </SceneBackground>,
    )
    const section = screen.getByTestId('scene-background').parentElement!
    const bg = screen.getByTestId('scene-background')

    // 처음 그릴 때는 랜딩과 같은 1배다
    expect(bg.style.transform).toMatch(/^translate\(0px(, 0px)?\) scale\(1\)$/)
    // 움직임은 확대가 시작될 때만 켜진다. 시작 값이 폭을 재기 전의 임시값에서 바뀔 때 전환이 끼면
    // 트리가 잠깐 커졌다 작아져 보인다
    expect(bg.style.transition).toBe('')
    // 곧 확대 배율에 닿는다: 390px 폭이면 트리 배율 ≈ 0.9126, 확대 ≈ 1.83
    await waitFor(() => expect(bg).toHaveAttribute('data-zoom', '1.83'))
    expect(bg.style.transition).toContain('transform')
    expect(bg.style.transform).toContain('scale(1.825')
    expect(screen.getByTestId('scale')).toHaveTextContent('0.9126')
    // 장면 상자(section)는 확대하지 않는다
    expect(section.style.transform).toBe('')
    expect(section.style.aspectRatio).toBeTruthy()
  })

  it('동작 줄이기가 켜져 있으면 움직임 없이 바로 확대된 모습이다', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true } as MediaQueryList))
    render(
      <SceneBackground treeZoom>
        <Probe />
      </SceneBackground>,
    )

    const bg = screen.getByTestId('scene-background')
    expect(bg).toHaveAttribute('data-zoom', '1.83')
    expect(bg.style.transition).toBe('')
  })

  it('줌인한 화면은 확대했다고 기록한다. 줌인이 아니면 기록하지 않는다 (#238)', () => {
    const { unmount } = render(<SceneBackground>{null}</SceneBackground>)
    expect(wasSceneZoomed()).toBe(false)
    unmount()

    render(<SceneBackground treeZoom>{null}</SceneBackground>)
    expect(wasSceneZoomed()).toBe(true)
  })

  it('줌아웃: 확대된 모습에서 시작해 1배로 줄어들고, 기록을 지운다. 트리 배율은 알리지 않는다 (#238)', async () => {
    render(
      <SceneBackground zoomOut>
        <Probe />
      </SceneBackground>,
    )
    const bg = screen.getByTestId('scene-background')

    // 처음에는 트리 화면에서 본 확대 모습 그대로다
    expect(bg.style.transform).toContain('scale(1.825')
    expect(bg).toHaveAttribute('data-zoom', '1.83')
    expect(bg.style.transition).toBe('')
    // 곧 1배로 돌아온다
    await waitFor(() => expect(bg).not.toHaveAttribute('data-zoom'))
    expect(bg.style.transition).toContain('transform')
    expect(bg.style.transform).toMatch(/scale\(1\)$/)
    expect(screen.getByTestId('scale')).toHaveTextContent('undefined')
    expect(wasSceneZoomed()).toBe(false)
  })

  it('줌아웃도 동작 줄이기가 켜져 있으면 움직임 없이 바로 1배다 (#238)', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true } as MediaQueryList))
    render(<SceneBackground zoomOut>{null}</SceneBackground>)

    const bg = screen.getByTestId('scene-background')
    expect(bg).not.toHaveAttribute('data-zoom')
    expect(bg.style.transition).toBe('')
  })
})
