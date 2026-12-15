import { render, screen, waitFor } from '@testing-library/react'

import { SceneBackground } from '@/components/layout/SceneBackground'
import { useSceneTreeScale } from '@/components/layout/scene-tree-fit'

function Probe() {
  return <p data-testid="scale">{String(useSceneTreeScale())}</p>
}

describe('SceneBackground treeZoom (#234)', () => {
  afterEach(() => vi.unstubAllGlobals())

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
    expect(bg.style.transition).toContain('transform')
    // 곧 확대 배율에 닿는다: 390px 폭이면 트리 배율 ≈ 0.9126, 확대 ≈ 1.83
    await waitFor(() => expect(bg).toHaveAttribute('data-zoom', '1.83'))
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
})
