import type { ReactNode } from 'react'

import { pageBackground } from '@/config/assets'
import { useNow } from '@/hooks/useNow'
import { USED_HEIGHT_RATIO, USED_WIDTH_RATIO, sceneBackgroundStyle } from '@/lib/scene-background'
import { isDaytimeInSeoul } from '@/lib/time'
import { cn } from '@/lib/utils'

/**
 * 장면의 가로:세로 비율. 화면 높이가 아니라 이미지에서 쓰는 영역(가로 80% × 세로 60%)으로 정해서,
 * 기기마다 화면 높이가 달라도 같은 그림이 보인다. 폭이 정해지면 높이가 따라온다 (본문 열 최대 448px)
 */
const SCENE_ASPECT_RATIO =
  (pageBackground.width * USED_WIDTH_RATIO) / (pageBackground.height * USED_HEIGHT_RATIO)

/**
 * 장면 최소 높이(px). 아주 좁은 화면에서 트리와 대화상자가 잘리지 않게 한다. 이보다 높으면 비율대로다.
 * 가로 모드는 본문 열 폭이 448px로 묶여 있어 장면 높이도 최대 약 480px이고, 화면보다 길면 스크롤한다
 */
const SCENE_MIN_HEIGHT = 352

/**
 * 배경 이미지가 깔린 장면 영역. 크기는 이미지에서 쓰는 영역(가로 80%, 세로 60%) 비율로 고정하고 넘치는 그림은 자른다.
 * 안에 트리·대화상자 같은 장면 요소를 아래쪽부터 쌓는다. 이 영역 아래의 버튼들은 배경 밖에서 가려지지 않게 놓인다
 */
export function SceneBackground({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const daytime = isDaytimeInSeoul(useNow())
  return (
    <section
      data-time={daytime ? 'day' : 'night'}
      className={cn(
        'pixelated relative flex shrink-0 flex-col justify-end overflow-hidden bg-scene-grass px-4 pb-4',
        className,
      )}
      style={{
        ...sceneBackgroundStyle(daytime),
        aspectRatio: String(SCENE_ASPECT_RATIO),
        minHeight: SCENE_MIN_HEIGHT,
      }}
    >
      {children}
    </section>
  )
}
