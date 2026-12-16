import { Link } from '@tanstack/react-router'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { NoIndex } from '@/components/common/NoIndex'
import { PageLayout } from '@/components/layout/PageLayout'
import { strings } from '@/config/strings'

/** 없는 주소 (전역 404). 없는 트리·없는 포켓몬 화면과 같은 모양이다 */
export function NotFoundPage() {
  useTrackOnce('error_view', { error_code: 'PAGE_NOT_FOUND' })
  return (
    <PageLayout className="items-center justify-center gap-3 text-center">
      <NoIndex />
      <h1 className="text-xl">{strings.notFound.title}</h1>
      <p className="text-muted-foreground">{strings.notFound.description}</p>
      <PixelActionButton asChild className="mt-4">
        <Link to="/">{strings.notFound.home}</Link>
      </PixelActionButton>
    </PageLayout>
  )
}
