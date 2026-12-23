import { createFileRoute } from '@tanstack/react-router'

import { LandingPage } from '@/pages/landing/LandingPage'
import { type LandingStep, parseLandingStep } from '@/pages/landing/landing-step'

interface LandingSearch {
  step?: LandingStep
  /** 로그인 실패로 돌아온 이유. 1/31 이후 새 계정이면 `signup-closed`다 (F-ACC-08) */
  loginError?: 'signup-closed'
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): LandingSearch => ({
    step: parseLandingStep(search.step),
    loginError: search.loginError === 'signup-closed' ? 'signup-closed' : undefined,
  }),
  component: LandingRoute,
})

function LandingRoute() {
  const { step, loginError } = Route.useSearch()
  return <LandingPage step={step} signupClosed={loginError === 'signup-closed'} />
}
