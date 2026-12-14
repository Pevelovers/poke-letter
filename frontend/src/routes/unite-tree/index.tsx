import { createFileRoute } from '@tanstack/react-router'

import { UniteTreePage } from '@/pages/unite/UniteTreePage'

export const Route = createFileRoute('/unite-tree/')({
  component: UniteTreePage,
})
