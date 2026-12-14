import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export interface UniteDraft {
  nickname: string
  content: string
  /** 고른 유나이트 포켓몬 (`uniteCharacterId`) */
  uniteCharacterId: number | null
  /** 중복 저장 방지 번호. 처음 보낼 때 만들고 성공하면 초안과 함께 지운다 */
  requestId?: string
}

export const emptyUniteDraft: UniteDraft = { nickname: '', content: '', uniteCharacterId: null }

interface UniteDraftState {
  draft: UniteDraft
  update: (patch: Partial<UniteDraft>) => void
  clear: () => void
}

/**
 * 작성 중인 유나이트 작별 편지. 개인 트리 메시지처럼 이 기기의 로컬스토리지에만 저장하고
 * 전송에 성공했을 때만 지운다 (POL-MSG-05). 트리가 하나뿐이라 초안도 하나다
 */
export const useUniteDraftStore = create<UniteDraftState>()(
  persist(
    (set) => ({
      draft: emptyUniteDraft,
      update: (patch) => set((state) => ({ draft: { ...state.draft, ...patch } })),
      clear: () => set({ draft: emptyUniteDraft }),
    }),
    {
      name: 'pokeletter:uniteDraft',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ draft: state.draft }),
    },
  ),
)
