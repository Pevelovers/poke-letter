import { createFileRoute } from '@tanstack/react-router'

import { UniteSentPage } from '@/pages/unite/UniteSentPage'

export const Route = createFileRoute('/unite-tree/sent')({
  component: UniteSentPage,
})
