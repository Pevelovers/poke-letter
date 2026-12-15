import { createFileRoute } from '@tanstack/react-router'

import { LandingPage } from '@/pages/landing/LandingPage'
import { type LandingStep, parseLandingStep } from '@/pages/landing/landing-step'

interface LandingSearch {
  step?: LandingStep
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): LandingSearch => ({
    step: parseLandingStep(search.step),
  }),
  component: LandingRoute,
})

function LandingRoute() {
  const { step } = Route.useSearch()
  return <LandingPage step={step} />
}
