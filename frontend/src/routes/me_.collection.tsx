import { createFileRoute } from '@tanstack/react-router'

import { CollectionPage } from '@/pages/me/CollectionPage'

export const Route = createFileRoute('/me_/collection')({
  component: CollectionPage,
})
