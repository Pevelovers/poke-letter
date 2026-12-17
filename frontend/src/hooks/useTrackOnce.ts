import { useEffect, useRef } from 'react'

import { track, type TrackParams } from '@/lib/analytics'

/** `ready`가 처음 참이 될 때 이벤트를 한 번 보낸다 */
export function useTrackOnce(event: string, params: TrackParams, ready = true) {
  const sent = useRef(false)
  useEffect(() => {
    if (!ready || sent.current) return
    sent.current = true
    track(event, params)
  })
}
