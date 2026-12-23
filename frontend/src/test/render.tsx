import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'

import { routeTree } from '@/routeTree.gen'

// 라우트 테스트는 연출 시간을 건너뛴다. 배달 타이머는 별도로 검증한다.
vi.mock('@/hooks/useLetterDelivery', () => ({ useLetterDelivery: () => true }))

/** 실제 라우트 트리로 path 화면을 그린다. 쿼리 캐시는 테스트마다 새로 만든다 */
export function renderRoute(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...result, router, queryClient }
}
