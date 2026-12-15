import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** 작성 폼을 열면 미리 선택되는 볼: 몬스터볼 (POL-CHR-10, PokéAPI 아이템 id) */
export const DEFAULT_BALL_ID = 4

export interface MessageDraft {
  nickname: string
  content: string
  characterId: number | null
  /** 확인 창에서 당첨된 이로치 여부 (POL-CHR-12) */
  shiny: boolean
  ballId: number
  /** 로그인한 사람의 계정 닉네임으로 닉네임 칸을 미리 채웠는지 (#257). 한 번 채운 뒤 사용자가 지워도 다시 채우지 않는다 */
  nicknamePrefilled?: boolean
  /** 포켓몬 공용 편지의 중복 저장 방지 번호 (POL-PUB-11). 처음 보낼 때 만들고 성공하면 초안과 함께 지운다 */
  requestId?: string
}

export const emptyDraft: MessageDraft = {
  nickname: '',
  content: '',
  characterId: null,
  shiny: false,
  ballId: DEFAULT_BALL_ID,
}

interface DraftState {
  drafts: Record<string, MessageDraft>
  update: (treeId: string, patch: Partial<MessageDraft>) => void
  clear: (treeId: string) => void
}

/**
 * 트리별 작성 중인 메시지. 포켓몬 공용 트리는 `pokemon:<도감 번호>` 키를 쓴다 ({@link publicDraftKey}). 작성자 기기의 로컬스토리지에만 저장한다 (POL-MSG-05).
 * 저장소를 쓸 수 없는 환경에서는 메모리에만 두고 작성은 그대로 할 수 있다 (ENV-02).
 * 전송에 성공했을 때만 clear한다.
 */
export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      drafts: {},
      update: (treeId, patch) =>
        set((state) => ({
          drafts: {
            ...state.drafts,
            [treeId]: { ...(state.drafts[treeId] ?? emptyDraft), ...patch },
          },
        })),
      clear: (treeId) =>
        set((state) => {
          const drafts = { ...state.drafts }
          delete drafts[treeId]
          return { drafts }
        }),
    }),
    {
      name: 'pokeletter:drafts',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ drafts: state.drafts }),
    },
  ),
)

export function useDraft(treeId: string): MessageDraft {
  return useDraftStore((state) => state.drafts[treeId] ?? emptyDraft)
}

/** 포켓몬 공용 트리 편지 초안의 키. 개인 트리 ID(10자 영숫자)와 겹치지 않는다 */
export function publicDraftKey(dexNo: number): string {
  return `pokemon:${dexNo}`
}
