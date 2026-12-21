import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { queryKeys } from '@/api/queries'
import { appNow } from '@/lib/dev-clock'

/** 공개 시각이 지났는데도 서버가 아직 공개하지 않았을 때 다시 묻는 간격 */
const RETRY_MS = 10_000
/** 먼 공개 시각까지 한 번에 기다리지 않고, 기기 시계 변화에 대비해 이 간격으로 다시 확인한다 */
const CHECK_MS = 60_000

/**
 * 남은 시간이 0이 되면 서버에 다시 묻는다 (POL-RVL-04). 화면은 서버가 `revealed: true`라고 답했을 때만 연다.
 * 기기 시계가 빠르거나 서버가 아직 공개하지 않았으면 몇 초 간격으로 계속 묻고, 공개되면 멈춘다.
 *
 * @param revealAt 설정의 공개 시각. 아직 못 받았으면 undefined
 * @param revealed 서버 응답의 공개 여부. 응답을 받기 전이면 undefined
 */
export function useRevealRefetch(revealAt: string | undefined, revealed: boolean | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!revealAt || revealed !== false) return
    // 첫 요청만 공개 후 0~5초로 분산한다. 1분마다 시계를 확인할 때도 같은 시각을 쓴다.
    const target = Date.parse(revealAt) + Math.floor(Math.random() * 5_001)
    let timer: number
    const check = () => {
      const left = target - appNow().getTime()
      if (left > 0) {
        timer = window.setTimeout(check, Math.min(left, CHECK_MS))
        return
      }
      // 트리 보기는 모두 서버가 공개 여부를 정한다 (개인·포켓몬·유나이트)
      for (const queryKey of [queryKeys.treeRoot, queryKeys.pokemonTrees, queryKeys.uniteTreeAll]) {
        void queryClient.invalidateQueries({ queryKey })
      }
      timer = window.setTimeout(check, RETRY_MS)
    }
    check()
    return () => window.clearTimeout(timer)
  }, [queryClient, revealAt, revealed])
}
