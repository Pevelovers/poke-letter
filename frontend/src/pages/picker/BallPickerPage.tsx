import { useQuery } from '@tanstack/react-query'

import { ballsQuery } from '@/api/queries'
import type { BallView } from '@/api/types'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { BackHeader } from '@/components/layout/BackHeader'
import { PageLayout } from '@/components/layout/PageLayout'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { cn } from '@/lib/utils'

interface BallPickerPageProps {
  selectedId: number | null
  onSelect: (ball: BallView) => void
  onBack: () => void
  /** 주면 헤더를 서비스 이름과 이 부제로 둔다 (친구 트리). 없으면 헤더에 뒤로 버튼과 제목을 둔다 */
  subtitle?: string
}

/** 장식 볼 선택기 (F-CHR-06). 38종 격자에서 하나를 고른다 */
export function BallPickerPage({ selectedId, onSelect, onBack, subtitle }: BallPickerPageProps) {
  const { data, isError } = useQuery(ballsQuery)

  return (
    <PageLayout
      {...(subtitle === undefined
        ? { headerLeft: <BackHeader title={strings.picker.ballTitle} onBack={onBack} /> }
        : { subtitle })}
      className="gap-4"
    >
      {subtitle !== undefined && <h1 className="text-xl">{strings.picker.ballTitle}</h1>}
      <p className="text-sm text-muted-foreground">{strings.picker.ballDescription}</p>
      {isError && <p className="py-10 text-center">{strings.picker.loadError}</p>}
      <ul className="grid grid-cols-3 gap-2">
        {data?.balls.map((ball) => {
          const selected = ball.ballId === selectedId
          return (
            <li key={ball.ballId}>
              <button
                type="button"
                onClick={() => onSelect(ball)}
                aria-pressed={selected}
                className={cn(
                  'flex h-24 w-full flex-col items-center justify-center gap-1 rounded-xl border-2 px-1',
                  selected ? 'border-primary bg-primary/5' : 'border-transparent bg-card',
                )}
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
      {/* 서비스 헤더를 쓰는 화면은 뒤로 버튼과 제목을 본문에 둔다 */}
      {subtitle !== undefined && (
        <PixelButton
          border={pixelBorder.dialog}
          fill={pixelFill}
          className="sticky bottom-3 mt-auto shrink-0"
          onClick={onBack}
        >
          {strings.common.back}
        </PixelButton>
      )}
    </PageLayout>
  )
}
