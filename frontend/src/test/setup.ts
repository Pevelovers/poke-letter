import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

import { resetMockState } from '@/api/mock/db'
import { seedMockLetters } from '@/test/mock-letters'
import { useDraftStore } from '@/stores/messageDraft'

// 라우트 코드 분할과 목 API 지연(300ms) 때문에 첫 화면이 늦게 뜰 수 있다
configure({ asyncUtilTimeout: 3000 })

// 목 API 상태와 임시 저장은 테스트마다 처음부터 시작한다. 앱 목에는 가짜 편지가 없어서 테스트용 편지를 채운다 (#209)
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  resetMockState()
  seedMockLetters()
  useDraftStore.setState({ drafts: {} })
})

// 시각(Date만)을 테스트마다 고정한다 (#212). 목 편지가 12/15의 고정 시각이고 한도·인기 순위가 "지금이 든 3시간 구간"을
// 기준으로 하므로, 실행 시각에 따라 결과가 달라지는 것을 막는다. 타이머는 가짜로 바꾸지 않는다.
// 12/17 12시는 목 편지가 모두 지난 뒤이고 공개일(12/25) 전이다. 특정 시각이 필요한 테스트는 안에서 다시 고정한다
const TEST_NOW = new Date('2026-12-17T12:00:00+09:00')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(TEST_NOW)
})

afterEach(() => {
  vi.useRealTimers()
})
