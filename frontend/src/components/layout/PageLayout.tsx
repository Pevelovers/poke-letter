import { useState, type ReactNode } from 'react'

import { LetterSlot } from '@/components/common/letter-slot'
import { useNow } from '@/hooks/useNow'
import { isDaytimeInSeoul } from '@/lib/time'
import { sceneBackgroundStyle } from '@/lib/scene-background'
import { cn } from '@/lib/utils'

import { AppHeader } from './AppHeader'
import { NoticeFooter } from './NoticeFooter'
import { SceneBackground } from './SceneBackground'

interface PageLayoutProps {
  children: ReactNode
  /** 헤더 오른쪽 (로그아웃 버튼 등) */
  headerRight?: ReactNode
  /** 헤더 왼쪽. 없으면 서비스 이름과 부제를 보여 준다 */
  headerLeft?: ReactNode
  /** 헤더 부제. 없으면 기본 부제다 (유나이트처럼 화면마다 바꿀 수 있다) */
  subtitle?: string
  hideHeader?: boolean
  /** 게임 배경 그림을 깔지 않는다 (개인정보 처리방침처럼 글을 읽는 화면). `scene`이 있으면 쓰지 않는다 */
  plainBackground?: boolean
  className?: string
  /** 배경 그림 아래, 배경 밖에 놓을 버튼들 (작성 화면의 보내기·뒤로). 있으면 배경은 `children` 영역에만 깔린다. `scene`이 없을 때만 쓴다 */
  actions?: ReactNode
  /** 배경 이미지가 깔린 장면 영역에 넣을 내용 (랜딩의 트리·대화상자). 있으면 본문(children)은 그 아래 배경 밖에 놓인다 */
  scene?: ReactNode
  /** 장면 배경을 트리 크기만큼 확대한다 (트리 화면, #234). `scene`이 있을 때만 쓴다 */
  sceneZoom?: boolean
  /** 확대된 배경에서 1배로 줄어들며 들어온다 (트리 화면에서 랜딩으로 돌아올 때, #238). `scene`이 있을 때만 쓴다 */
  sceneZoomOut?: boolean
  /** 장면에서 트리 아래에 놓는 것(대화상자)의 높이(px). 확대한 트리가 그만큼 작아진다 */
  sceneBottomInset?: number
}

/**
 * 모든 화면의 뼈대. 모바일 폭(360px 안팎) 기준으로 그리고,
 * 데스크톱에서는 가운데 정렬된 모바일 폭으로 보여 준다 (ENV-03).
 * 비공식 고지는 모든 화면 하단에 둔다 (POL-IP-01).
 */
export function PageLayout({
  children,
  headerRight,
  headerLeft,
  subtitle,
  hideHeader = false,
  plainBackground = false,
  className,
  actions,
  scene,
  sceneZoom = false,
  sceneZoomOut = false,
  sceneBottomInset,
}: PageLayoutProps) {
  const [letterSlot, setLetterSlot] = useState<HTMLDivElement | null>(null)
  const [letterActions, setLetterActions] = useState<HTMLDivElement | null>(null)
  const daytime = isDaytimeInSeoul(useNow())
  return (
    <div className="flex min-h-svh justify-center bg-muted">
      <div className="flex w-full max-w-md flex-col bg-background">
        {!hideHeader && <AppHeader subtitle={subtitle} left={headerLeft} right={headerRight} />}
        {scene ? (
          // 장면(배경 이미지 + 트리·대화상자)을 위에 두고, 본문(버튼 등)은 그 아래 배경 밖에 세로로 쌓는다
          // 편지 창은 장면 안 편지지 자리에 그린다. 장면 안(내 트리의 보낸 편지 탭)에서 여는 편지도 같은 자리를 쓴다
          <LetterSlot value={{ paper: letterSlot, actions: letterActions }}>
            <SceneBackground
              treeZoom={sceneZoom}
              zoomOut={sceneZoomOut}
              bottomInset={sceneBottomInset}
            >
              <div ref={setLetterSlot} className="letter-slot" />
              {scene}
            </SceneBackground>
            <main className={cn('flex flex-1 flex-col px-4 pt-4 pb-6', className)}>
              <div
                ref={setLetterActions}
                className="letter-actions flex flex-col gap-3 empty:hidden"
              />
              {children}
            </main>
          </LetterSlot>
        ) : actions ? (
          // 배경은 본문(children) 영역에만 깔고, 버튼은 그 아래 배경 밖에 놓는다
          <main className="flex flex-1 flex-col pb-6" data-time={daytime ? 'day' : 'night'}>
            <div className="relative px-4 py-4">
              {!plainBackground && (
                <div
                  aria-hidden
                  className="pixelated pointer-events-none absolute inset-0 overflow-hidden bg-scene-grass"
                  style={sceneBackgroundStyle(daytime)}
                />
              )}
              <div className={cn('relative flex flex-col', className)}>{children}</div>
            </div>
            <div className="flex flex-col gap-2 px-4 pt-4">{actions}</div>
          </main>
        ) : (
          <main
            className="relative flex flex-1 flex-col px-4 pt-4 pb-6"
            data-time={daytime ? 'day' : 'night'}
          >
            {/*
              장면이 따로 없는 화면: 배경 그림을 화면 높이 60%의 띠로 본문 뒤에 깐다. 본문이 더 길면 띠 아래는 기본 바탕이다.
              plainBackground면 띠를 깔지 않는다
            */}
            {!plainBackground && (
              <div
                aria-hidden
                className="pixelated pointer-events-none absolute inset-x-0 top-0 h-[60svh] overflow-hidden bg-scene-grass"
                style={sceneBackgroundStyle(daytime)}
              />
            )}
            <div className={cn('relative flex flex-1 flex-col', className)}>{children}</div>
          </main>
        )}
        <NoticeFooter />
      </div>
    </div>
  )
}
