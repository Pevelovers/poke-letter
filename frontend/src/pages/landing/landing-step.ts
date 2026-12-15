/** 랜딩 단계. 처음 화면(1단계)은 단계 값이 없다. 주소의 `?step=`으로 남긴다 */
export type LandingStep = 'send' | 'unite'

const STEPS: readonly LandingStep[] = ['send', 'unite']

/** 주소의 `step` 값이 알려진 단계일 때만 돌려준다. 그 밖의 값은 처음 화면으로 본다 */
export function parseLandingStep(value: unknown): LandingStep | undefined {
  return STEPS.find((step) => step === value)
}
