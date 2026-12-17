import { SceneTreeIntro } from '@/components/layout/SceneTreeIntro'
import { useSceneTreeScale } from '@/components/layout/scene-tree-fit'

import { DecorationPager, type DecorationPagerProps } from './DecorationPager'
import { TreeScene } from './TreeScene'

/**
 * 트리 화면의 트리. 장면(`SceneBackground treeZoom`)이 정한 배율로 그려 장면 높이 안에 들어오고 (#234),
 * 들어올 때 배경과 함께 랜딩 트리 크기에서 제 크기로 커진다 (#248).
 * `pager`를 주면 장식 쪽 넘기기를 걷는 포켓몬 아래(대화상자 위)에 겹쳐 둔다 (트리 크기는 그대로다)
 */
export function FittedTreeScene({
  pager,
  ...props
}: Parameters<typeof TreeScene>[0] & { pager?: DecorationPagerProps }) {
  const treeScale = useSceneTreeScale()
  return (
    <div className="relative">
      <SceneTreeIntro>
        <TreeScene {...props} treeScale={props.treeScale ?? treeScale} />
      </SceneTreeIntro>
      {pager && (
        // 위 끝을 걷는 포켓몬 칸(.pokemon-walker)의 아래 경계(장면 바닥에서 8px 위)에 맞춘다: 높이 24px - 16px.
        // 버튼만 누를 수 있게 해, 옆을 걷는 포켓몬을 가리지 않는다
        <div className="pointer-events-none absolute inset-x-0 -bottom-4 z-30">
          <DecorationPager {...pager} />
        </div>
      )}
    </div>
  )
}
