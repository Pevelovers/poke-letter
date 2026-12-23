import { createFileRoute } from '@tanstack/react-router'

import { MyTreePage } from '@/pages/me/MyTreePage'

export interface MySearch {
  /** 내 트리의 "보낸 편지" 탭 (#151). 친구 편지·포켓몬 답장 탭은 주소에 남기지 않는다 */
  tab?: 'sent'
  /** 개발용 목 미리보기(`?preview=letters` 등). 탭을 바꿔도 지워지지 않게 남긴다 */
  preview?: string
}

export const Route = createFileRoute('/me')({
  validateSearch: (search: Record<string, unknown>): MySearch => ({
    tab: search.tab === 'sent' ? 'sent' : undefined,
    preview: import.meta.env.DEV && typeof search.preview === 'string' ? search.preview : undefined,
  }),
  component: MyTreeRoute,
})

function MyTreeRoute() {
  const { tab } = Route.useSearch()
  return <MyTreePage tab={tab} />
}
