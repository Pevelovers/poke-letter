import { create } from 'zustand'

interface DevClockState {
  /** 실제 시각에 더하는 값(ms). 0이면 지금 시각 */
  offsetMs: number
  setOffset: (offsetMs: number) => void
}

/**
 * 테스트용 임시 시계 (목 모드 전용). 값은 메모리에만 있어 새로고침하면 오늘로 돌아온다.
 * 운영 서버(`VITE_API_MOCK=false`)에서는 도구 막대가 없어 항상 0이고, 공개 여부는 서버가 정한다
 */
export const useDevClock = create<DevClockState>()((set) => ({
  offsetMs: 0,
  setOffset: (offsetMs) => set({ offsetMs }),
}))

/** 화면과 목 API가 함께 쓰는 "지금". 임시 시계를 켰으면 건너뛴 시각이다 */
export function appNow(): Date {
  return new Date(Date.now() + useDevClock.getState().offsetMs)
}
