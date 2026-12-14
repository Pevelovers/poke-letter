import { createFileRoute } from '@tanstack/react-router'

import { UniteWritePage } from '@/pages/unite/UniteWritePage'

export const Route = createFileRoute('/unite-tree/write/')({
  component: UniteWritePage,
})
