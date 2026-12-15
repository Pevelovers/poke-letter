import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { uniteTreeQuery } from '@/api/queries'
import { ActionButton } from '@/components/common/ActionButton'
import { PageLayout } from '@/components/layout/PageLayout'
import { strings } from '@/config/strings'

/** 작별 편지를 보낸 뒤. 12/25 전이면 그때 읽을 수 있다고 알려 준다 */
export function UniteSentPage() {
  const { data: tree } = useQuery(uniteTreeQuery(0))
  return (
    <PageLayout
      className="items-center justify-center gap-4 text-center"
      subtitle={strings.unite.headerSubtitle}
    >
      <h1 className="text-xl">{strings.unite.sentTitle}</h1>
      <p className="text-muted-foreground">
        {tree?.revealed ? strings.unite.sentDescriptionRevealed : strings.unite.sentDescription}
      </p>
      <div className="mt-6 flex w-full flex-col gap-2">
        <ActionButton asChild>
          <Link to="/unite-tree">{strings.unite.viewTree}</Link>
        </ActionButton>
        <ActionButton asChild variant="outline">
          <Link to="/">{strings.unite.back}</Link>
        </ActionButton>
      </div>
    </PageLayout>
  )
}
