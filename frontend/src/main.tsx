import { QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initAnalytics, trackPageView } from '@/lib/analytics'
import { preventDragOutsideEditable } from '@/lib/prevent-drag'
import { queryClient } from '@/lib/query-client'
import { routeTree } from '@/routeTree.gen'

import './index.css'

preventDragOutsideEditable()
initAnalytics()

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
})

router.subscribe('onResolved', trackPageView)

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
