import { SceneTreeIntro } from '@/components/layout/SceneTreeIntro'
import { useSceneTreeScale } from '@/components/layout/scene-tree-fit'

import { TreeScene } from './TreeScene'

/**
 * 트리 화면의 트리. 장면(`SceneBackground treeZoom`)이 정한 배율로 그려 장면 높이 안에 들어오고 (#234),
 * 들어올 때 배경과 함께 랜딩 트리 크기에서 제 크기로 커진다 (#248)
 */
export function FittedTreeScene(props: Parameters<typeof TreeScene>[0]) {
  const treeScale = useSceneTreeScale()
  return (
    <SceneTreeIntro>
      <TreeScene {...props} treeScale={props.treeScale ?? treeScale} />
    </SceneTreeIntro>
  )
}
