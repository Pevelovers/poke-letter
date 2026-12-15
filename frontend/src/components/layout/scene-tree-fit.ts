import { createContext, useContext } from 'react'

/** 장면(`SceneBackground`)이 정한 트리 배율. 트리 화면의 트리가 장면 높이에 들어오게 하는 값이다 (#234) */
export const SceneTreeScaleContext = createContext<number | undefined>(undefined)

/** 장면 안에서 트리 배율을 읽는다. 줌인 장면이 아니면 `undefined`(트리 기본 크기) */
export function useSceneTreeScale(): number | undefined {
  return useContext(SceneTreeScaleContext)
}
