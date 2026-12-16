import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react'

import { pageBackground } from '@/config/assets'
import { useNow } from '@/hooks/useNow'
import { clearSceneZoomed, markSceneZoomed, zoomedSceneBottomInset } from '@/lib/scene-zoom-memory'
import { treeZoomFor } from '@/lib/tree-geometry'
import { USED_HEIGHT_RATIO, USED_WIDTH_RATIO, sceneBackgroundStyle } from '@/lib/scene-background'
import { isDaytimeInSeoul } from '@/lib/time'
import { cn } from '@/lib/utils'

import { SceneIntroContext, SceneTreeScaleContext, type SceneIntro } from './scene-tree-fit'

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

/** 장면 너비에서 장면 높이를 구한다 (이미지 영역 비율, 최소 높이). 장면 안 내용이 넘치지 않는다고 볼 때의 높이다 */
function sceneHeightFor(width: number): number {
  return Math.max(SCENE_MIN_HEIGHT, width / SCENE_ASPECT_RATIO)
}

/** 너비를 아직 잴 수 없을 때(처음 그릴 때, 테스트) 쓰는 폭 */
const FALLBACK_WIDTH = 390
/** 줌인·줌아웃이 끝나기까지 걸리는 시간(ms). 천천히 다가가는 느낌을 주려고 길게 잡았다 (#248) */
const ZOOM_DURATION_MS = 1600
/** 처음과 끝이 부드러운 곡선 (ease-in-out). 배경과 트리가 같은 값을 쓴다 */
const ZOOM_EASING = 'cubic-bezier(0.45, 0, 0.2, 1)'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * 배경 이미지가 깔린 장면 영역. 크기는 이미지에서 쓰는 영역(가로 80%, 세로 60%) 비율로 고정하고 넘치는 그림은 자른다.
 * 안에 트리·대화상자 같은 장면 요소를 아래쪽부터 쌓는다. 이 영역 아래의 버튼들은 배경 밖에서 가려지지 않게 놓인다.
 * `treeZoom`이면 (트리 화면, #234) 들어올 때 배경 그림을 랜딩 트리 크기에서 이 화면 트리 크기만큼 확대한다.
 * 장면 상자의 너비·높이는 그대로이고 그림만 `transform`으로 키우며, 동작 줄이기가 켜져 있으면 바로 확대된 모습이다.
 * 이때 트리가 장면 높이에 들어오는 배율을 `useSceneTreeScale()`로 알려 준다.
 * `zoomOut`이면 (랜딩, #238) 반대로 트리 화면의 확대된 모습에서 시작해 1배로 줄어든다.
 * 그 트리 화면에 대화상자가 있었으면(`bottomInset`) 그때의 트리 자리·크기에서 시작한다
 */
export function SceneBackground({
  children,
  className,
  treeZoom = false,
  zoomOut = false,
  bottomInset,
  ref,
}: {
  children: ReactNode
  className?: string
  treeZoom?: boolean
  zoomOut?: boolean
  /** 트리 아래에 놓는 것(대화상자)의 높이(px). 트리 배율을 그만큼 줄인다 */
  bottomInset?: number
  ref?: Ref<HTMLElement>
}) {
  const daytime = isDaytimeInSeoul(useNow())
  const sectionRef = useRef<HTMLElement | null>(null)
  const [width, setWidth] = useState(0)
  // 움직이는 화면이면 false에서 시작해 첫 그림 뒤에 true가 된다. 줌인은 true일 때 확대, 줌아웃은 true일 때 1배다
  const animated = treeZoom || zoomOut
  const [entered, setEntered] = useState(() => !animated || prefersReducedMotion())
  const reducedMotion = prefersReducedMotion()

  // 줌아웃은 직전 트리 화면의 값을 쓴다. 기록은 곧 지워지므로 처음 그릴 때 읽어 둔다
  const [leftInset] = useState(zoomedSceneBottomInset)
  const inset = zoomOut ? leftInset : bottomInset

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!animated || !section) return
    const measure = () => setWidth(section.getBoundingClientRect().width)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(section)
    return () => observer.disconnect()
  }, [animated])

  // 트리 화면이 확대된 배경을 보여 줬다고 기록한다. 랜딩이 이어서 줌아웃한다
  useEffect(() => {
    if (treeZoom) markSceneZoomed(bottomInset)
  }, [treeZoom, bottomInset])

  // 줌아웃을 시작했으니 기록을 지운다 (다음 랜딩 방문은 그대로 보인다)
  useEffect(() => {
    if (zoomOut) clearSceneZoomed()
  }, [zoomOut])

  // 첫 그림을 그린 다음 확대를 시작해야 움직임이 보인다
  useEffect(() => {
    if (!animated || entered) return
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)))
    return () => cancelAnimationFrame(frame)
  }, [animated, entered])

  const sceneWidth = width > 0 ? width : FALLBACK_WIDTH
  const fit = animated ? treeZoomFor(sceneWidth, sceneHeightFor(sceneWidth), inset) : null
  // 지금 확대된 모습인지: 줌인은 들어온 뒤, 줌아웃은 들어오기 전
  const zoomed = treeZoom ? entered : !entered
  // 움직임은 확대가 시작될 때만 켠다. 시작 값이 폭을 재기 전의 임시값에서 실제 값으로 바뀔 때
  // 전환이 끼면 트리가 잠깐 커졌다 작아져 보인다 (#248)
  const transition =
    reducedMotion || !entered ? undefined : `transform ${ZOOM_DURATION_MS}ms ${ZOOM_EASING}`
  // 트리도 같은 시간·곡선으로 같이 커지거나 작아진다 (SceneTreeIntro)
  const intro: SceneIntro | undefined = fit
    ? { mode: treeZoom ? 'in' : 'out', width: sceneWidth, fit, atStart: !entered, transition }
    : undefined

  return (
    <SceneIntroContext value={intro}>
      <SceneTreeScaleContext value={treeZoom ? fit?.treeScale : undefined}>
        <section
          ref={(node) => {
            sectionRef.current = node
            if (typeof ref === 'function') ref(node)
            else if (ref) ref.current = node
          }}
          data-time={daytime ? 'day' : 'night'}
          className={cn(
            'pixelated relative isolate flex shrink-0 flex-col justify-end overflow-hidden bg-scene-grass px-4 pb-4',
            className,
          )}
          style={{ aspectRatio: String(SCENE_ASPECT_RATIO), minHeight: SCENE_MIN_HEIGHT }}
        >
          {/* 배경 그림 층. 확대는 이 층만 한다 (장면 상자는 그대로) */}
          <div
            aria-hidden
            data-testid="scene-background"
            data-zoom={fit && zoomed ? fit.zoom.toFixed(2) : undefined}
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              ...sceneBackgroundStyle(daytime),
              ...(fit && {
                transformOrigin: `${fit.origin.x}px ${fit.origin.y}px`,
                transform: zoomed
                  ? `translate(${fit.translate.x}px, ${fit.translate.y}px) scale(${fit.zoom})`
                  : 'translate(0px, 0px) scale(1)',
                transition,
              }),
            }}
          />
          {children}
        </section>
      </SceneTreeScaleContext>
    </SceneIntroContext>
  )
}
