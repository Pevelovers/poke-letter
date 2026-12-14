import type { QueryClient } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'

import { NotFoundPage } from '@/pages/NotFoundPage'
import { DevClockToolbar } from '@/components/dev/DevClockToolbar'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  // 어느 경로에도 맞지 않는 주소는 모두 이 화면으로 온다
  notFoundComponent: NotFoundPage,
})

function RootLayout() {
  return (
    <>
      <Outlet />
      {/* 목 모드에서만 그린다. 운영 빌드(VITE_API_MOCK=false)는 상수로 접혀 코드째 빠진다 */}
      {import.meta.env.VITE_API_MOCK !== 'false' && <DevClockToolbar />}
      {import.meta.env.DEV && (
        <>
          <ReactQueryDevtools buttonPosition="bottom-left" />
          <TanStackRouterDevtools position="bottom-right" />
        </>
      )}
    </>
  )
}
