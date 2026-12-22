import { loadSpriteMetrics, type SpriteBounds } from '@/lib/sprite-shadow'

export interface WalkerPosition {
  x: number
  depth: number
  width: number
}

const GAP = 8

// 날개나 꼬리까지 포함한 96px 그림 기준. 큰 그림은 뒤로 보낸다.
export function preferredDepth({ width, height }: SpriteBounds) {
  const size = Math.max(width, height)
  return size >= 68 ? GAP * 2 : size >= 52 ? GAP : 0
}

// 같은 줄에서는 몸 너비의 일부만 겹치도록 하고, 이미 가까우면 멀어지는 방향은 허용한다.
export function blocked(
  group: Set<WalkerPosition>,
  self: WalkerPosition,
  x: number,
  depth: number,
) {
  for (const other of group) {
    if (other === self) continue
    const distance = Math.abs(other.x - x)
    const vertical = Math.abs(other.depth - depth)
    const spacing = (self.width + other.width) * (vertical < GAP / 2 ? 0.36 : 0.2)
    if (distance < spacing && distance < Math.abs(other.x - self.x)) return true
  }
  return false
}

interface WalkOptions {
  group: Set<WalkerPosition>
  walker: HTMLElement
  step: HTMLElement
  shadow: HTMLElement | null
  imageUrl: string
  scale: number
  range: number
  home: number
  speed: number
  isJumping: () => boolean
}

export function walkCompanion({
  group,
  walker,
  step,
  shadow,
  imageUrl,
  scale,
  range,
  home,
  speed,
  isJumping,
}: WalkOptions) {
  const pos = { x: home * range, depth: GAP, width: 48 * scale }
  group.add(pos)
  let base = GAP
  let targetDepth = base
  let correction = 0
  let facingRight = false
  let target = pos.x
  let restUntil = 0
  let sidestepping = false
  let frame = 0
  let last = performance.now()

  const place = () => {
    walker.style.transform =
      pos.x || facingRight
        ? `translateX(${pos.x.toFixed(1)}px)${facingRight ? ' scaleX(-1)' : ''}`
        : ''
    walker.style.bottom = `${8 + correction + pos.depth}px`
    walker.style.zIndex = String(28 - Math.round(pos.depth))
  }
  place()
  void loadSpriteMetrics(imageUrl).then((metrics) => {
    if (!group.has(pos) || !metrics) return
    // 80px 칸 가운데 놓인 96px 이미지의 y=88이 칸의 아래 끝이다.
    correction = (metrics.footprint.bottom - 88) * scale
    pos.width = metrics.bounds.width * scale
    base = preferredDepth(metrics.bounds)
    pos.depth = targetDepth = base
    place()
  })

  function adjacentDepth() {
    if (base === GAP) return Math.random() < 0.5 ? 0 : 2 * GAP
    return GAP
  }

  function chooseTarget() {
    target = (Math.random() * 2 - 1) * range
    targetDepth = base
    if (Math.abs(target - pos.x) > 40 && Math.random() < 0.25) {
      targetDepth = adjacentDepth()
    }
  }

  function tick(time: number) {
    const dt = Math.min(64, Math.max(0, time - last)) / 1000
    last = time
    let moving = time >= restUntil && !isJumping()
    if (sidestepping && !isJumping()) {
      const remaining = targetDepth - pos.depth
      pos.depth += Math.sign(remaining) * Math.min(Math.abs(remaining), 16 * dt)
      sidestepping = Math.abs(remaining) > 16 * dt
      moving = true
      place()
    } else if (moving) {
      const dx = target - pos.x
      const direction = Math.sign(dx)
      const x = pos.x + direction * Math.min(Math.abs(dx), speed * dt)
      const dy = targetDepth - pos.depth
      const depth = pos.depth + Math.sign(dy) * Math.min(Math.abs(dy), 10 * dt)
      if (blocked(group, pos, x, depth)) {
        moving = false
        restUntil = time + 350 + Math.random() * 650
        target = -direction * range
        // 양쪽이 모두 막히면 옆줄로 비켜서 빠져나갈 공간을 만든다.
        const trapped = blocked(group, pos, pos.x - direction, pos.depth)
        targetDepth = trapped && pos.depth === base ? adjacentDepth() : base
        sidestepping = trapped
      } else {
        pos.x = x
        pos.depth = depth
        if (direction) facingRight = direction > 0
        place()
        if (Math.abs(dx) <= speed * dt) {
          restUntil = time + 600 + Math.random() * 2400
          chooseTarget()
        }
      }
    }
    step.classList.toggle('pokemon-hop', moving)
    shadow?.classList.toggle('shadow-hop', moving)
    frame = requestAnimationFrame(tick)
  }

  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  function start() {
    cancelAnimationFrame(frame)
    step.classList.remove('pokemon-hop')
    shadow?.classList.remove('shadow-hop')
    if (motion?.matches) return
    chooseTarget()
    frame = requestAnimationFrame(tick)
  }
  if (typeof requestAnimationFrame === 'function') start()
  motion?.addEventListener?.('change', start)
  return () => {
    group.delete(pos)
    motion?.removeEventListener?.('change', start)
    if (frame) cancelAnimationFrame(frame)
  }
}
