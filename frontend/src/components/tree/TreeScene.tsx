import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { track, walkerPlace } from '@/lib/analytics'
import type { Decoration } from '@/api/types'
import type { CompanionWalker } from '@/lib/companions'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { SpriteShadow } from '@/components/common/SpriteShadow'
import { assets, spriteSize, treeSprite } from '@/config/assets'
import { strings } from '@/config/strings'
import { isDaytimeInSeoul } from '@/lib/time'
import { LANDING_TREE_SCALE, TREE_SCENE_HEIGHT } from '@/lib/tree-geometry'
import { cn } from '@/lib/utils'

import { walkCompanion, type WalkerPosition } from './walk-companion'
import { BallImage } from '@/components/tree/BallImage'
import { Ornament } from './Ornament'

/**
 * 볼 장식 한 변(px). 볼 그림의 여백을 잘라 모든 볼을 이 크기로 통일한다 (2026-12-15, 이전: 원본 30px의 2배라
 * 실제 볼 크기가 출처마다 달랐다). 장식 자리 사이 가장 좁은 간격(약 54px)보다 작게 둔다
 */
const BALL_SIZE = 40

const TREE_WIDTH = Math.round(treeSprite.frameWidth * treeSprite.scale * treeSprite.widthRatio)
const TREE_HEIGHT = treeSprite.frameHeight * treeSprite.scale

/** 트리 장면 높이(px). 배율을 쓰면 같이 줄인다 */
const SCENE_HEIGHT = TREE_SCENE_HEIGHT

/**
 * 트리 위 장식 자리 10곳 (POL-TRE-04 한 페이지 10개).
 * 값은 화면에 그린 트리(266×387) 안에서 장식 중심의 px 좌표다.
 * 줄(1·2·3·4개)마다 가지 위에 오도록 에디터(/editor)에서 맞춘 값이다.
 * [제안] 배치 방식은 디자인 확정 전 임시값이다 (design.md "남은 결정").
 */
const SLOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  // 둥근 나무(art-temp/tree.png)의 잎 안에 4줄(1·2·3·4개)로 둔다. 위로 갈수록 잎이 좁다 (2026-12-15)
  [133, 95],
  [95, 148],
  [171, 148],
  [62, 203],
  [133, 198],
  [204, 203],
  [42, 258],
  [102, 253],
  [164, 253],
  [224, 258],
]

/** 스프라이트시트를 프레임 수만큼 넘기는 눈 애니메이션 값 (index.css `.tree-sprite`) */
const treeStyle = {
  width: TREE_WIDTH,
  height: TREE_HEIGHT,
  backgroundImage: `url(${treeSprite.src})`,
  backgroundSize: `${TREE_WIDTH * treeSprite.frames}px ${TREE_HEIGHT}px`,
  '--tree-sheet-end': `-${TREE_WIDTH * treeSprite.frames}px`,
  '--tree-frames': treeSprite.frames,
  '--tree-snow-duration': `${treeSprite.frames / treeSprite.fps}s`,
} as CSSProperties

interface TreeSceneProps {
  decorations?: (Decoration | Pick<Decoration, 'ball'>)[]
  /** 볼 대신 트리에 달 장식 (유나이트 우표). 주면 `decorations` 대신 같은 자리에 순서대로 단다 */
  ornaments?: ReadonlyArray<{ key: number; node: ReactNode }>
  /** 장식 자리. 볼보다 큰 장식을 달 때 바꾼다. 좌표 기준은 `SLOTS`와 같고 트리 밖으로 나가도 된다 */
  slots?: ReadonlyArray<readonly [x: number, y: number]>
  onDecorationClick?: (decoration: Decoration) => void
  now: Date
  /** 트리 바닥을 걸어 다닐 포켓몬 (랜딩 인기 트리). 어떤 포켓몬의 트리인지 보여 준다. `onPress`는 누를 때마다 부른다 */
  /** `jumpInPlace`면 걷지 않고 가운데에서 계속 뛴다 */
  walker?: {
    shiny?: boolean
    fallbackImageUrl?: string
    imageUrl: string
    name: string
    onPress?: () => void
    jumpInPlace?: boolean
  }
  /**
   * 트리 옆을 걷는 포켓몬 (트리 주인이 연 답장의 포켓몬, POL-CMP-06~11). 고르기는 `pickCompanions`가 한다.
   * 그림을 누르면 해당 포켓몬을 알린다.
   */
  companions?: readonly CompanionWalker[]
  companionRound?: number
  onCompanionPress?: (companion: CompanionWalker) => void
  /** 트리(장식 포함) 크기 배율. 랜딩은 0.8 (2026-12-15). 장면 높이도 같이 줄인다 */
  treeScale?: number
  /** 트리 가운데를 둘 가로 위치(0~1, 화면 왼쪽 기준). 없으면 정중앙. 랜딩은 0.3 */
  treeAnchor?: number
  /** 장면 높이(px). 트리 밑동은 장면 바닥에서 32px 위에 놓인다. 없으면 440px × treeScale */
  sceneHeight?: number
}

/** 야외 배경 + 트리 + 볼 장식. 서울 일출·일몰 기준으로 낮과 밤이 바뀐다 (F-TRE-10) */
export function TreeScene({
  decorations = [],
  ornaments,
  slots = SLOTS,
  onDecorationClick,
  now,
  walker,
  companions = [],
  companionRound = 0,
  onCompanionPress,
  treeScale = 1,
  treeAnchor,
  sceneHeight,
}: TreeSceneProps) {
  const [group] = useState(() => new Set<WalkerPosition>())
  const daytime = isDaytimeInSeoul(now)
  // 새 트리 그림이 없으면(운영 서버에 아직 없을 때 등) 예전 눈 덮인 트리로 그린다
  const [treeImageFailed, setTreeImageFailed] = useState(false)
  const items =
    ornaments ??
    decorations.map((decoration, index) =>
      'messageId' in decoration
        ? {
            key: decoration.messageId,
            node: (
              <Ornament
                decoration={decoration}
                size={BALL_SIZE}
                onClick={onDecorationClick && (() => onDecorationClick(decoration))}
              />
            ),
          }
        : {
            key: index,
            node: (
              <BallImage
                src={decoration.ball.imageUrl}
                alt={decoration.ball.name}
                size={BALL_SIZE}
              />
            ),
          },
    )

  return (
    <div
      data-testid="tree-scene"
      data-time={daytime ? 'day' : 'night'}
      // 배경은 화면 전체(PageLayout)가 그린다. 트리 장면은 투명하게 두어 배경 위에 트리만 올린다
      className={cn(
        'pixelated relative -mx-4 flex items-end overflow-hidden',
        treeAnchor === undefined ? 'justify-center' : 'justify-start',
      )}
      style={{ height: sceneHeight ?? SCENE_HEIGHT * treeScale }}
    >
      {walker && <Walker {...walker} scale={walkerScaleFor(treeScale)} />}
      {companions.length > 0 && (
        // 걷는 포켓몬 칸은 장면 기준으로 놓이므로, 묶음은 자리를 차지하지 않는다
        <ul key={companionRound} aria-label={strings.tree.companions} className="contents">
          {companions.map((companion, index) => (
            <li
              key={companion.key}
              className={companionRound ? 'companion-return contents' : 'contents'}
            >
              <Walker
                imageUrl={companion.imageUrl}
                fallbackImageUrl={companion.fallbackImageUrl}
                shiny={companion.shiny}
                name={companion.name}
                scale={walkerScaleFor(treeScale)}
                pressable={Boolean(onCompanionPress)}
                onPress={() => onCompanionPress?.(companion)}
                group={group}
                home={homeFor(companion.homeIndex ?? index, companions.length)}
              />
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative mb-8 shrink-0 origin-bottom"
        style={{
          width: TREE_WIDTH,
          height: TREE_HEIGHT,
          // 트리 가운데가 화면 폭의 treeAnchor 지점에 오게 한다 (배율은 가운데 기준이라 위치가 그대로다)
          marginLeft:
            treeAnchor === undefined
              ? undefined
              : `calc(${treeAnchor * 100}% - ${TREE_WIDTH / 2}px)`,
          // 장식 자리와 볼 크기를 함께 줄이려고 트리 묶음 전체를 배율로 줄인다
          transform: treeScale === 1 ? undefined : `scale(${treeScale})`,
        }}
      >
        {treeImageFailed ? (
          <div aria-hidden className="tree-sprite absolute inset-0" style={treeStyle} />
        ) : (
          <img
            src={daytime ? assets.tree : assets.treeNight}
            alt=""
            aria-hidden
            draggable={false}
            onError={() => setTreeImageFailed(true)}
            // 트리 칸 안에 비율대로 맞추고 바닥에 붙인다. 원본이 큰 그림이라 부드럽게 줄인다
            className="absolute inset-0 size-full object-contain object-bottom select-none [image-rendering:auto]"
          />
        )}
        <ul aria-label="장식">
          {items.slice(0, slots.length).map(({ key, node }, index) => {
            const [x, y] = slots[index]
            return (
              // 크기 0인 칸에서 가운데 정렬해 자리 중심에 둔다. translate를 쓰면 장식마다
              // 쌓임 맥락이 생겨 닉네임이 다음 장식의 그림 아래로 깔린다
              <li
                key={key}
                className="absolute flex size-0 items-center justify-center"
                style={{ left: x, top: y }}
              >
                {node}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** 연속으로 눌러도 점프는 이 간격(ms)에 한 번만 한다. 점프하는 동안에도 다시 뛰지 않는다 */
const JUMP_COOLDOWN_MS = 500

/** 점프 애니메이션 길이(ms). index.css의 .pokemon-jump와 같다 */
const JUMP_DURATION_MS = 900

/**
 * 트리가 랜딩(0.5배)보다 커진 만큼 걷는 포켓몬도 키우되, 커진 폭의 절반만 키운다 (#260).
 * 트리와 같은 비율로 키우면 피카츄도 크게 보이고, 원래 큰 포켓몬은 더 크게 보인다. 랜딩(0.5배)은 그대로 1배다
 */
const WALKER_GROWTH = 0.5
function walkerScaleFor(treeScale: number): number {
  return 1 + (treeScale / LANDING_TREE_SCALE - 1) * WALKER_GROWTH
}

/** 걷는 범위(트리 가운데 기준 ±px)와 속도(px/초) */
const WALK_RANGE = 110
const WALK_SPEED = 28
/** 걷는 포켓몬 칸의 절반 너비(px, 배율 1). 장면 가장자리에서 얼마나 떨어져야 하는지 계산에 쓴다 */
const WALKER_HALF_WIDTH = 40

/** 목적지에 닿으면 이 범위(ms)에서 무작위로 멈춰 쉰다 */
const PAUSE_MIN_MS = 600
const PAUSE_MAX_MS = 3000

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * 트리 옆 포켓몬이 처음 서 있는 자리(걷는 범위 안 -1~1). 여러 마리가 한곳에 겹치지 않게 고르게 나눈다.
 * 동작 줄이기를 켜면 이 자리에 계속 서 있다 (POL-CMP-06)
 */
function homeFor(index: number, count: number): number {
  return count === 1 ? 0 : -1 + (2 * index) / (count - 1)
}

/**
 * 트리 바닥을 걷는 포켓몬 (랜딩 인기 트리, #117). 무작위 목적지까지 걸어가 무작위 시간(0.6~3초) 쉬고 다시 걷는다.
 * 움직임은 화면을 다시 그리지 않도록 요소의 transform을 직접 바꾼다. 포켓몬 정면 스프라이트는 왼쪽을 보고 있어서
 * 오른쪽으로 갈 때만 좌우를 뒤집는다. 걷는 동안에만 통통 뛰는 걸음(.pokemon-hop)을 붙인다.
 * 누르면 웅크렸다 뛰어오르고 천천히 내려와 살짝 튕긴다. 기기에서 동작 줄이기를 켜면 가운데에 서 있고 뛰지 않는다
 */
function Walker({
  imageUrl,
  fallbackImageUrl,
  shiny = false,
  name,
  scale,
  onPress,
  jumpInPlace = false,
  pressable = true,
  group,
  home = 0,
}: {
  imageUrl: string
  /** `imageUrl`을 불러오지 못하면 보여 줄 이미지. 없으면 기본 오너먼트 */
  fallbackImageUrl?: string
  shiny?: boolean
  name: string
  scale: number
  onPress?: () => void
  jumpInPlace?: boolean
  /** `false`면 누를 수 없는 그림만 걷는다 (트리 옆 포켓몬, POL-CMP-06) */
  pressable?: boolean
  group?: Set<WalkerPosition>
  /** 처음 서 있는 자리. 걷는 범위 안 -1(왼쪽 끝)~1(오른쪽 끝), 기본은 가운데 */
  home?: number
}) {
  const [jumps, setJumps] = useState(0)
  const [jumping, setJumping] = useState(false)
  const jumpingRef = useRef(false)
  const lastJumpAt = useRef(0)
  const endTimer = useRef<number | undefined>(undefined)
  const walkerRef = useRef<HTMLDivElement>(null)
  const stepRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLSpanElement>(null)

  useEffect(() => () => window.clearTimeout(endTimer.current), [])

  useEffect(() => {
    const walker = walkerRef.current
    const step = stepRef.current
    if (!walker || !step || jumpInPlace) return
    // 크기에 맞춰 걷는 범위와 속도도 키운다. 범위는 장면 밖으로 나가지 않게 장면 폭 안으로 줄인다.
    // 묶음(ul·li)은 display: contents라 걷는 칸의 위치 기준은 장면이다
    const scene = walker.closest<HTMLElement>('[data-testid="tree-scene"]')
    const sceneWidth = scene?.clientWidth ?? 0
    const range =
      sceneWidth > 0
        ? Math.min(WALK_RANGE * scale, Math.max(0, sceneWidth / 2 - WALKER_HALF_WIDTH * scale - 4))
        : WALK_RANGE * scale
    if (group) {
      return walkCompanion({
        group,
        walker,
        step,
        shadow: shadowRef.current,
        imageUrl,
        scale,
        range,
        home,
        speed: WALK_SPEED * scale,
        isJumping: () => jumpingRef.current,
      })
    }
    let x = home * range
    if (x !== 0) walker.style.transform = `translateX(${x.toFixed(1)}px)`
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || typeof window.requestAnimationFrame !== 'function') return
    const speed = WALK_SPEED * scale
    let target = randomBetween(-range, range)
    let facingRight = target > x
    let restUntil = 0
    let last = performance.now()
    let frame = 0

    const tick = (time: number) => {
      // 탭이 가려졌다 돌아오면 시간이 크게 튀므로 한 번에 너무 많이 움직이지 않게 자른다
      const elapsed = Math.min(64, time - last)
      last = time
      const resting = time < restUntil || jumpingRef.current
      if (!resting) {
        const direction = Math.sign(target - x)
        x += direction * speed * (elapsed / 1000)
        if (direction !== 0) facingRight = direction > 0
        if (direction === 0 || (direction > 0 ? x >= target : x <= target)) {
          x = target
          restUntil = time + randomBetween(PAUSE_MIN_MS, PAUSE_MAX_MS)
          target = randomBetween(-range, range)
        }
      }
      walker.style.transform = `translateX(${x.toFixed(1)}px) scaleX(${facingRight ? -1 : 1})`
      step.classList.toggle('pokemon-hop', !resting)
      shadowRef.current?.classList.toggle('shadow-hop', !resting)
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [scale, jumpInPlace, home, group, imageUrl])

  const jump = () => {
    // 점프를 쉬는 동안에 눌러도 누른 것은 알린다
    track('pokemon_tap', { pokemon_name: name, ...walkerPlace(window.location.pathname) })
    onPress?.()
    if (jumpInPlace) return
    const now = Date.now()
    if (jumpingRef.current || now - lastJumpAt.current < JUMP_COOLDOWN_MS) return
    lastJumpAt.current = now
    jumpingRef.current = true
    setJumps((count) => count + 1)
    setJumping(true)
    // 애니메이션 끝 이벤트는 브라우저마다 이름이 달라 시간으로 끝낸다. 점프 길이(index.css)와 같다
    window.clearTimeout(endTimer.current)
    endTimer.current = window.setTimeout(() => {
      jumpingRef.current = false
      setJumping(false)
    }, JUMP_DURATION_MS)
  }

  return (
    // 걷는 칸 자체는 누르기를 막지 않고, 포켓몬 그림 부분만 누를 수 있다
    <div
      ref={walkerRef}
      className="pokemon-walker pointer-events-none absolute bottom-2 left-1/2 z-20 -ml-10 size-20"
    >
      {/* 크기는 바깥 칸(걷는 위치)과 따로 바닥 가운데를 기준으로 키운다 */}
      <div
        className="size-full origin-bottom"
        style={scale === 1 ? undefined : { transform: `scale(${scale})` }}
      >
        <SpriteShadow
          ref={shadowRef}
          src={imageUrl}
          animationClassName={cn(jumping && 'shadow-jump', jumpInPlace && 'shadow-jump-loop')}
        />
        <Sparkle spriteSrc={imageUrl} active={shiny} className="size-full" compact small>
          <div ref={stepRef} className="relative size-full">
            {pressable ? (
              <button
                type="button"
                onClick={jump}
                aria-label={strings.landing.jumpWalker(name)}
                data-jumps={jumps}
                // 점프 중에는 다시 뛰지 않고 끝나면 클래스를 떼므로, 다음 점프는 클래스를 다시 붙이기만 해도 처음부터 돈다.
                // 예전처럼 key를 바꿔 다시 만들면 그림(img)까지 새로 그려져 점프 직전에 깜박였다
                className={cn(
                  'pointer-events-auto absolute inset-2 origin-bottom',
                  jumping && 'pokemon-jump',
                  jumpInPlace && 'pokemon-jump-loop',
                )}
              >
                <PixelImage
                  src={imageUrl}
                  fallbackSrc={fallbackImageUrl}
                  alt={name}
                  width={spriteSize.pokemon.width}
                  height={spriteSize.pokemon.height}
                  scale={1}
                  smooth
                  className="pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2"
                  fallback={
                    fallbackImageUrl && (
                      <PixelImage
                        src={assets.defaultOrnament}
                        alt={name}
                        width={spriteSize.pokemon.width}
                        height={spriteSize.pokemon.height}
                        scale={1}
                        smooth
                        className="pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2"
                      />
                    )
                  }
                />
              </button>
            ) : (
              <div className="absolute inset-2">
                <PixelImage
                  src={imageUrl}
                  fallbackSrc={fallbackImageUrl}
                  alt={name}
                  width={spriteSize.pokemon.width}
                  height={spriteSize.pokemon.height}
                  scale={1}
                  smooth
                  className="absolute top-1/2 left-1/2 max-w-none -translate-1/2"
                  // 이로치 → 일반 → 기본 오너먼트 순으로 보여 준다 (POL-IP-03)
                  fallback={
                    fallbackImageUrl && (
                      <PixelImage
                        src={assets.defaultOrnament}
                        alt={name}
                        width={spriteSize.pokemon.width}
                        height={spriteSize.pokemon.height}
                        scale={1}
                        smooth
                        className="absolute top-1/2 left-1/2 max-w-none -translate-1/2"
                      />
                    )
                  }
                />
              </div>
            )}
          </div>
        </Sparkle>
      </div>
    </div>
  )
}
