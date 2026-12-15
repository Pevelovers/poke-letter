import { useSceneTreeScale } from '@/components/layout/scene-tree-fit'

import { TreeScene } from './TreeScene'

/** 트리 화면의 트리. 장면(`SceneBackground treeZoom`)이 정한 배율로 그려 장면 높이 안에 들어온다 (#234) */
export function FittedTreeScene(props: Parameters<typeof TreeScene>[0]) {
  const treeScale = useSceneTreeScale()
  return <TreeScene {...props} treeScale={props.treeScale ?? treeScale} />
}
