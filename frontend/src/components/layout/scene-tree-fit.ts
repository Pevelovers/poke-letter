import { createContext, useContext } from 'react'

import type { TreeZoom } from '@/lib/tree-geometry'

/** 장면(`SceneBackground`)이 정한 트리 배율. 트리 화면의 트리가 장면 높이에 들어오게 하는 값이다 (#234) */
export const SceneTreeScaleContext = createContext<number | undefined>(undefined)

/** 장면 안에서 트리 배율을 읽는다. 줌인 장면이 아니면 `undefined`(트리 기본 크기) */
export function useSceneTreeScale(): number | undefined {
  return useContext(SceneTreeScaleContext)
}

/**
 * 배경이 움직이는 동안 트리도 같이 커지거나 작아지게 하는 값 (#248).
 * 배경과 같은 시간·곡선으로 움직여야 트리가 배경에서 미끄러지지 않는다
 */
export interface SceneIntro {
  /** 'in': 트리 화면(랜딩 트리 크기 → 이 화면 트리 크기), 'out': 랜딩(이 화면 트리 크기 → 랜딩 트리 크기) */
  mode: 'in' | 'out'
  /** 장면 너비(px) */
  width: number
  fit: TreeZoom
  /** 움직이기 전이면 true. 첫 그림 뒤에 false가 된다 (동작 줄이기면 처음부터 false) */
  atStart: boolean
  /** `transition` 값. 동작 줄이기면 없다 */
  transition: string | undefined
}

export const SceneIntroContext = createContext<SceneIntro | undefined>(undefined)

export function useSceneIntro(): SceneIntro | undefined {
  return useContext(SceneIntroContext)
}
