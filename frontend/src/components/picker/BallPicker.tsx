import { useQuery } from '@tanstack/react-query'

import { scrollFog } from '@/lib/scroll-fog'
import { track } from '@/lib/analytics'
import { ballsQuery } from '@/api/queries'
import type { BallView } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

interface BallPickerProps {
  selectedId: number | null
  onSelect: (ball: BallView) => void
}

/** 장식 볼 선택기 (F-CHR-06). 38종 격자에서 하나를 고른다 */
export function BallPicker({ selectedId, onSelect }: BallPickerProps) {
  const { data, isError } = useQuery(ballsQuery)

  return (
    <div className="flex flex-col gap-3">
      {isError && <p className="py-10 text-center">{strings.picker.loadError}</p>}
      <ul
        ref={scrollFog}
        className="scroll-fog grid max-h-90 grid-cols-3 gap-2 overflow-y-auto [--fog-size:40px]"
      >
        {data?.balls.map((ball) => {
          return (
            <li key={ball.ballId}>
              <button
                type="button"
                onClick={() => {
                  track('ball_select', { ball_id: ball.ballId })
                  onSelect(ball)
                }}
                aria-pressed={ball.ballId === selectedId}
                // 지금 고른 볼은 따로 꾸미지 않는다. 선택 상태는 화면 읽기(aria-pressed)로만 알린다
                className="flex h-24 w-full flex-col items-center justify-center gap-1 px-1"
              >
                <PixelImage
                  src={ball.imageUrl}
                  alt=""
                  width={spriteSize.ball.width}
                  height={spriteSize.ball.height}
                  scale={2}
                />
                <span className="w-full truncate text-center font-game text-base">{ball.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
