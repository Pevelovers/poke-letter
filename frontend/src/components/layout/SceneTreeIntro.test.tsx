import { render, screen, waitFor } from '@testing-library/react'

import { SceneBackground } from '@/components/layout/SceneBackground'
import { SceneTreeIntro } from '@/components/layout/SceneTreeIntro'

/** 제 크기·제 자리. jsdom은 translate(0px, 0px)를 translate(0px)로 줄여 쓴다 */
const IDENTITY = /^translate\(0px(, 0px)?\) scale\(1\)$/

describe('SceneTreeIntro (#248)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('움직이는 장면이 아니면 감싸지 않고 그대로 보여 준다', () => {
    render(
      <SceneBackground>
        <SceneTreeIntro>
          <p>트리</p>
        </SceneTreeIntro>
      </SceneBackground>,
    )

    expect(screen.getByText('트리')).toBeInTheDocument()
    expect(screen.queryByTestId('scene-tree-intro')).not.toBeInTheDocument()
  })

  it('줌인: 트리는 랜딩 트리 크기(배경 확대의 역수)에서 시작해 제 크기로 커진다. 배경과 같은 시간·곡선이다', async () => {
    render(
      <SceneBackground treeZoom>
        <SceneTreeIntro>
          <p>트리</p>
        </SceneTreeIntro>
      </SceneBackground>,
    )
    const intro = screen.getByTestId('scene-tree-intro')
    const bg = screen.getByTestId('scene-background')

    // 시작: 배경 확대(≈1.825)의 역수(≈0.548)로 작고, 랜딩 트리 밑동 자리에서 시작한다
    expect(intro.style.transform).toMatch(/^translate\(.+\) scale\(0\.547/)
    // 움직임은 시작할 때만 켜진다 (시작 값이 바뀔 때 전환이 끼지 않게)
    expect(intro.style.transition).toBe('')
    // 끝: 제 크기·제 자리. 배경과 같은 시간·곡선으로 움직인다
    await waitFor(() => expect(intro.style.transform).toMatch(IDENTITY))
    expect(intro.style.transition).toBe(bg.style.transition)
    expect(intro.style.transition).toContain('1600ms')
  })

  it('줌아웃: 트리는 이 화면 트리 크기(배경 확대)에서 시작해 랜딩 트리 크기로 줄어든다', async () => {
    render(
      <SceneBackground zoomOut>
        <SceneTreeIntro>
          <p>트리</p>
        </SceneTreeIntro>
      </SceneBackground>,
    )
    const intro = screen.getByTestId('scene-tree-intro')

    expect(intro.style.transform).toMatch(/^translate\(.+\) scale\(1\.82/)
    await waitFor(() => expect(intro.style.transform).toMatch(IDENTITY))
  })

  it('동작 줄이기가 켜져 있으면 움직임 없이 제 크기다', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true } as MediaQueryList))
    render(
      <SceneBackground treeZoom>
        <SceneTreeIntro>
          <p>트리</p>
        </SceneTreeIntro>
      </SceneBackground>,
    )

    const intro = screen.getByTestId('scene-tree-intro')
    expect(intro.style.transform).toMatch(IDENTITY)
    expect(intro.style.transition).toBe('')
  })
})
