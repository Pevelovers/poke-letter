import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { uniteTreeQuery } from '@/api/queries'
import type { PageInfo } from '@/api/types'

/**
 * 유나이트 트리의 다음·이전 쪽을 미리 받는다. 화살표를 눌렀을 때 데이터와 우표 그림을 기다리지 않게 한다.
 * 그림 주소는 데이터가 와야 알 수 있어 데이터를 받은 뒤 이어서 불러온다
 */
export function usePrefetchUnitePages(page: PageInfo | undefined) {
  const queryClient = useQueryClient()
  const number = page?.number
  const totalPages = page?.totalPages

  useEffect(() => {
    if (number === undefined || totalPages === undefined) return
    for (const neighbor of [number + 1, number - 1]) {
      if (neighbor < 0 || neighbor >= totalPages) continue
      queryClient
        .ensureQueryData(uniteTreeQuery(neighbor))
        .then(({ decorations }) => {
          for (const { uniteCharacter } of decorations) {
            new Image().src = uniteCharacter.stampImageUrl
          }
        })
        // 미리 받기는 실패해도 된다. 그 쪽으로 넘기면 다시 받는다
        .catch(() => {})
    }
  }, [queryClient, number, totalPages])
}
