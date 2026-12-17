import { useEffect, useState, type Ref } from 'react'

import { loadFootprint, shadowBox, type Footprint } from '@/lib/sprite-shadow'
import { cn } from '@/lib/utils'

/**
 * 포켓몬 발밑 그림자. 가운데에 그린 96×96 그림과 같은 칸을 차지하므로 그림의 형제로, 그림보다 앞 순서에 둔다.
 * 그림은 바닥에 남아야 해서 뛰는 요소 밖에 두고, `animationClassName`(index.css `.shadow-*`)으로
 * 뛰는 동안 작아지고 옅어지게 한다. 크기와 자리는 그림을 재서 정하며, 재기 전에는 보이지 않는다
 */
export function SpriteShadow({
  src,
  animationClassName,
  ref,
}: {
  src: string
  animationClassName?: string | false
  ref?: Ref<HTMLSpanElement>
}) {
  const [measured, setMeasured] = useState<{ src: string; footprint: Footprint }>()

  useEffect(() => {
    let ignore = false
    void loadFootprint(src).then((footprint) => {
      if (!ignore) setMeasured({ src, footprint })
    })
    return () => {
      ignore = true
    }
  }, [src])

  const box = measured?.src === src ? shadowBox(measured.footprint) : undefined

  return (
    <span
      aria-hidden
      data-testid="sprite-shadow"
      className="pointer-events-none absolute top-1/2 left-1/2 block size-24 -translate-1/2"
    >
      <span className={cn('absolute block', !box && 'invisible')} style={box}>
        {/* 흐림은 안쪽에 고정하고 바깥만 움직여, 뛰는 동안 흐림을 다시 계산하지 않게 한다 */}
        <span ref={ref} className={cn('block size-full', animationClassName)}>
          <span className="sprite-shadow block size-full rounded-full" />
        </span>
      </span>
    </span>
  )
}
