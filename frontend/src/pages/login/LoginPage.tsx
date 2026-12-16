import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { LoginPanel } from '@/components/login/LoginPanel'
import { TreeScene } from '@/components/tree/TreeScene'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { LANDING_TREE_ANCHOR, LANDING_TREE_SCALE } from '@/lib/tree-geometry'

/**
 * `/login` 소셜 로그인. 랜딩과 같은 게임 배경 장면(`scene`)에 랜딩과 같은 크기·자리의 빈 트리를 두고
 * 그 아래에 대화상자("로그인 방식을 선택해주세요")를 둔다. 로그인 버튼은 장면 아래 배경 밖에 놓는다
 */
export function LoginPage() {
  const now = useNow()
  return (
    <PageLayout
      scene={
        <div className="flex flex-col gap-3">
          <TreeScene
            decorations={[]}
            now={now}
            treeScale={LANDING_TREE_SCALE}
            treeAnchor={LANDING_TREE_ANCHOR}
          />
          <TypingDialog className="relative z-40" text={strings.login.prompt} />
        </div>
      }
    >
      <LoginPanel />
    </PageLayout>
  )
}
