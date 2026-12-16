import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { useEffect } from 'react'

import { meQuery } from '@/api/queries'
import { finishLogin, pendingLogin } from '@/lib/login-tracking'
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

/**
 * 로그인하러 다녀온 직후(화면을 새로 연 때)에만 내 정보를 한 번 물어 로그인 성공을 센다.
 * 화면이 쓰는 조회를 건드리지 않게 구독하지 않고 한 번만 받는다
 */
function useTrackLogin() {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (pendingLogin() === null) return
    queryClient.fetchQuery(meQuery).then(
      () => finishLogin(true),
      () => finishLogin(false),
    )
  }, [queryClient])
}

function RootLayout() {
  useTrackLogin()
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
