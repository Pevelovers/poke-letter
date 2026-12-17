import type { ComponentProps, ReactNode } from 'react'

import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { useNow } from '@/hooks/useNow'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'

interface SentLayoutProps {
  /** 대화상자 대사. 이름을 아직 모르면 비워 둔다 */
  dialog: string
  subtitle?: string
  /** 게임 화면의 트리에 달 것들 */
  tree?: Omit<ComponentProps<typeof FittedTreeScene>, 'now'>
  /** 게임 화면 아래의 안내와 버튼 */
  children: ReactNode
}

/** 편지를 보낸 뒤 화면의 틀. 트리 화면처럼 게임 화면(트리, 대화상자)을 위에 두고 버튼은 그 아래에 둔다 */
export function SentLayout({ dialog, subtitle, tree, children }: SentLayoutProps) {
  const now = useNow()
  return (
    <PageLayout
      subtitle={subtitle}
      className="gap-4 text-center"
      sceneZoom
      sceneBottomInset={SCENE_DIALOG_INSET}
      scene={
        <div className="flex flex-col gap-3">
          <FittedTreeScene decorations={[]} {...tree} now={now} />
          <TypingDialog as="p" className="relative z-40" text={dialog} />
        </div>
      }
    >
      {children}
    </PageLayout>
  )
}
