import { createFileRoute } from '@tanstack/react-router'

import { SentLettersPage } from '@/pages/me/SentLettersPage'

export const Route = createFileRoute('/me_/letters')({
  component: SentLettersPage,
})
