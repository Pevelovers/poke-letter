import { useEffect, useRef, useState } from 'react'

import { Sparkle } from '@/components/common/Sparkle'
import { landingShiny } from '@/lib/companions'
import { track } from '@/lib/analytics'
import { PixelImage } from '@/components/common/PixelImage'
import { SpriteShadow } from '@/components/common/SpriteShadow'
import { assets, spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { cn } from '@/lib/utils'

/** 누른 뒤 눈과 문구가 나타나기까지(ms) */
export const SNOW_DELAY_MS = 2000
/** 눈 안내 문구를 보여 주는 시간(ms) */
export const MESSAGE_DURATION_MS = 5000
/** 눈이 내리는 시간(ms) */
export const SNOW_DURATION_MS = 30_000
/** 눈이 그칠 때 서서히 사라지는 시간(ms). 눈이 내리는 시간의 마지막 부분이다 */
const FADE_OUT_MS = 1500
/** 한 번에 내리는 눈송이 수 */
const FLAKE_COUNT = 40
const MAX_FALL_SECONDS = 5.6
/** 눈송이 투명도 후보 (40~80%) */
const FLAKE_OPACITIES = [0.4, 0.5, 0.6, 0.7, 0.8] as const

interface Flake {
  id: number
  left: number
  size: number
  opacity: number
  delay: number
  duration: number
}

/** 눈이 시작될 때마다 한 번만 뽑는다 */
function makeFlakes(seed: number, gradual = false): Flake[] {
  return Array.from({ length: FLAKE_COUNT }, (_, index) => ({
    id: seed * 1000 + index,
    left: Math.random() * 100,
    size: 3 + Math.random() * 4,
    opacity: FLAKE_OPACITIES[Math.floor(Math.random() * FLAKE_OPACITIES.length)],
    // 처음 한 바퀴 동안 고르게 흩어져 시작하고, 이후 같은 속도로 계속 내린다 (예전 속도의 0.5배)
    delay: gradual ? ((index + Math.random()) / FLAKE_COUNT) * 3 : Math.random() * MAX_FALL_SECONDS,
    duration: 3.2 + Math.random() * (MAX_FALL_SECONDS - 3.2),
  }))
}

/** 공개 전에는 일시적으로 눈을 내리고, 공개 후에는 눈과 점프를 함께 켜고 끈다. */
export function DelibirdSnow({
  christmas,
  onMessageChange,
}: {
  christmas: boolean
  onMessageChange: (message: string | null) => void
}) {
  const shiny = landingShiny('delibird', 225)
  const src = shiny ? assets.delibirdShiny : assets.delibird
  const [flakes, setFlakes] = useState<Flake[]>(() => (christmas ? makeFlakes(0, true) : []))
  const [loop, setLoop] = useState(christmas)
  const [hopping, setHopping] = useState(false)
  const [fading, setFading] = useState(false)
  const busy = useRef(false)
  const runs = useRef(0)
  const timers = useRef<number[]>([])

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }
  useEffect(
    () => () => {
      clearTimers()
      onMessageChange(null)
    },
    [onMessageChange],
  )

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms))
  }

  // 그치는 중에는 다음 낙하가 시작되기 전에 화면 밖에서 눈송이를 없앤다.
  const retireFlake = (id: number) => {
    setFlakes((current) => current.filter((flake) => flake.id !== id))
  }

  const start = () => {
    if (christmas) {
      clearTimers()
      setLoop(!loop)
      if (loop) {
        // 애니메이션 이벤트가 생략되는 환경에서도 남은 눈송이를 정리한다.
        later(MAX_FALL_SECONDS * 1000, () => setFlakes([]))
      } else {
        track('snow_start')
        // 바로 다시 눌러도 아직 떨어지고 있는 눈송이는 그대로 둔다.
        const fresh = makeFlakes(++runs.current, true)
        setFlakes((current) => [...current, ...fresh.slice(0, FLAKE_COUNT - current.length)])
      }
      onMessageChange(loop ? strings.landing.snowStopped : strings.landing.snowStarted)
      later(MESSAGE_DURATION_MS, () => onMessageChange(null))
      return
    }
    if (busy.current) return
    track('snow_start')
    busy.current = true
    runs.current += 1
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    setHopping(!reduceMotion)
    later(600, () => setHopping(false))
    later(SNOW_DELAY_MS, () => {
      setFlakes(makeFlakes(runs.current))
      onMessageChange(strings.landing.snowStarted)
    })
    later(SNOW_DELAY_MS + MESSAGE_DURATION_MS, () => onMessageChange(null))
    // 그치기 직전부터 눈송이 전체를 서서히 투명하게 한다
    later(SNOW_DELAY_MS + SNOW_DURATION_MS - FADE_OUT_MS, () => setFading(true))
    later(SNOW_DELAY_MS + SNOW_DURATION_MS, () => {
      setFlakes([])
      setFading(false)
      busy.current = false
      timers.current = []
    })
  }

  return (
    <>
      {/* 눈송이: 장면 전체 위에서 아래로 떨어진다. 누르기를 막지 않는다 */}
      {/* 눈송이가 장면 높이(cqh)만큼 떨어지도록 크기 기준(container)을 두고, 그칠 때 서서히 투명하게 한다 */}
      <div
        aria-hidden
        className={cn(
          '[container-type:size] pointer-events-none absolute inset-0 z-30 overflow-hidden transition-opacity ease-out',
          fading && 'opacity-0',
        )}
        style={{ transitionDuration: `${FADE_OUT_MS}ms` }}
      >
        {flakes.map((flake) => (
          <span
            key={flake.id}
            data-testid="snowflake"
            onAnimationStart={christmas && !loop ? () => retireFlake(flake.id) : undefined}
            onAnimationIteration={christmas && !loop ? () => retireFlake(flake.id) : undefined}
            className="snowflake absolute top-0 rounded-full bg-white"
            style={{
              left: `${flake.left}%`,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
            }}
          />
        ))}
      </div>
      {/* 배경 이미지 위쪽에서 10% 지점, 가로 가운데 */}
      <button
        type="button"
        onClick={start}
        aria-label={loop ? strings.landing.delibirdStopLabel : strings.landing.delibirdLabel}
        className="absolute top-[10%] left-1/2 z-20 size-16 -translate-x-1/2 -translate-y-1/2"
      >
        <SpriteShadow
          src={src}
          animationClassName={cn((hopping || loop) && 'shadow-delibird', loop && 'delibird-loop')}
        />
        <span
          className={cn(
            'block size-full',
            (hopping || loop) && 'delibird-hop',
            loop && 'delibird-loop',
          )}
        >
          <Sparkle active={shiny} spriteSrc={src} className="size-full" compact small>
            <PixelImage
              src={src}
              fallbackSrc={shiny ? assets.delibird : undefined}
              alt={strings.landing.delibird}
              width={spriteSize.pokemon.width}
              height={spriteSize.pokemon.height}
              scale={1}
              smooth
              className="pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2"
            />
          </Sparkle>
        </span>
      </button>
    </>
  )
}
