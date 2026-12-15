import type { ReactNode } from 'react'

import { LANDING_TREE_ANCHOR, TREE_BASE_LIFT } from '@/lib/tree-geometry'

import { useSceneIntro } from './scene-tree-fit'

/** 장면 상자 왼쪽 끝에서 이 묶음(본문 칸)이 시작하는 거리. 장면의 가로 여백(px-4) */
const SCENE_PADDING_X = 16

/**
 * 트리를 감싸 배경 줌인·줌아웃에 맞춰 트리 크기와 자리를 같이 바꾼다 (#248).
 * 배경이 랜딩 트리 크기에서 이 화면 트리 크기로 커질 때, 트리도 같은 시간·곡선으로
 * 랜딩 트리 크기·자리에서 제 크기·자리로 커진다. 줌아웃(랜딩)은 반대로 움직인다.
 * 움직이는 장면이 아니면 그대로 보여 준다.
 *
 * 트리 밑동을 기준점으로 크기를 바꾸고, 시작 자리는 배경에서 랜딩 트리 밑동이 있던 자리다
 */
export function SceneTreeIntro({ children }: { children: ReactNode }) {
  const intro = useSceneIntro()
  if (!intro) return children

  const { mode, width, fit, atStart, transition } = intro
  // 트리 밑동의 가로 위치(장면 기준). 트리 화면은 가운데, 랜딩은 왼쪽에서 앵커 비율 지점
  const baseX = mode === 'in' ? width / 2 : LANDING_TREE_ANCHOR * width
  // 이 화면 트리 밑동 → 랜딩 트리 밑동으로 가는 거리
  const dx = fit.origin.x - fit.target.x
  const dy = fit.origin.y - fit.target.y
  const start =
    mode === 'in'
      ? `translate(${dx}px, ${dy}px) scale(${1 / fit.zoom})`
      : `translate(${-dx}px, ${-dy}px) scale(${fit.zoom})`

  return (
    <div
      data-testid="scene-tree-intro"
      style={{
        transformOrigin: `${baseX - SCENE_PADDING_X}px calc(100% - ${TREE_BASE_LIFT}px)`,
        transform: atStart ? start : 'translate(0px, 0px) scale(1)',
        transition,
      }}
    >
      {children}
    </div>
  )
}
