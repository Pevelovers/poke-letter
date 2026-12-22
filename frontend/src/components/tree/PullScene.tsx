import { ChevronDown } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'

import { pixelCorners } from '@/lib/pixel-corners'

const THRESHOLD = 72
const COOLDOWN_MS = 300
const indicatorClip = pixelCorners([4, 3, 2, 1])

function PixelRefresh({ progress }: { progress: number }) {
  const arrow = 'M1 5V3H2V2H3V1H8V2H9V3H10V1H12V6H7V4H8V3H4V4H3V5Z'
  return (
    <div
      className={progress === 1 ? 'bg-[#F8F8F8] text-[#606768]' : 'bg-[#606768] text-[#F8F8F8]'}
      style={{ clipPath: indicatorClip, transform: `translateY(${Math.round(progress * 38)}px)` }}
    >
      <svg
        className="size-9 p-1.5"
        viewBox="0 0 12 12"
        fill="currentColor"
        shapeRendering="crispEdges"
        style={{ transform: `rotate(${progress * 360}deg)` }}
      >
        <path d={arrow} />
        <path transform="rotate(180 6 6)" d={arrow} />
      </svg>
    </div>
  )
}

/** 화면 맨 위에서 터치나 마우스로 장면을 아래로 당길 때만 브라우저 새로고침을 대신한다. */
export function PullScene({ onPull, children }: { onPull?: () => void; children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [hint, setHint] = useState(true)
  const enabled = !!onPull
  const refresh = useEffectEvent(() => onPull?.())

  useEffect(() => {
    const el = scene.current
    if (!el || !enabled) return
    let start: Touch | MouseEvent | undefined
    let dragged = false
    let distance = 0
    let nextAllowed = 0
    function cancel() {
      start = undefined
      distance = 0
      setProgress(0)
    }
    function beginMouse(event: MouseEvent) {
      if (event.button !== 0 || window.scrollY > 0) return
      cancel()
      dragged = false
      start = event
      event.preventDefault()
      window.addEventListener('mousemove', moveMouse)
      window.addEventListener('mouseup', endMouse)
      window.addEventListener('blur', cancelMouse)
    }
    function moveMouse(event: MouseEvent) {
      if (!start) return
      if (!dragged && event.clientY - start.clientY < 5) return
      update(event, event)
      if (distance > 0) dragged = true
    }
    function detachMouse() {
      window.removeEventListener('mousemove', moveMouse)
      window.removeEventListener('mouseup', endMouse)
      window.removeEventListener('blur', cancelMouse)
    }
    function cancelMouse() {
      detachMouse()
      cancel()
    }
    function endMouse() {
      detachMouse()
      end()
    }
    function blockDragClick(event: MouseEvent) {
      if (dragged && event.detail > 0) {
        event.preventDefault()
        event.stopPropagation()
        dragged = false
      }
    }
    function begin(event: TouchEvent) {
      dragged = false
      cancel()
      if (event.touches.length === 1 && window.scrollY <= 0) start = event.touches[0]
    }
    function move(event: TouchEvent) {
      if (!start) return
      if (event.touches.length !== 1 || !event.cancelable) return cancel()
      update(event.touches[0], event)
    }
    function update(finger: Touch | MouseEvent, event: Event) {
      if (!start) return
      const dy = finger.clientY - start.clientY
      const dx = Math.abs(finger.clientX - start.clientX)
      if (dy <= 0 || dx >= dy) return cancel()
      event.preventDefault()
      setHint(false)
      distance = dy
      if (performance.now() >= nextAllowed) setProgress(Math.min(1, dy / THRESHOLD))
    }
    function end() {
      if (distance >= THRESHOLD && performance.now() >= nextAllowed) {
        nextAllowed = performance.now() + COOLDOWN_MS
        refresh()
      }
      cancel()
    }
    el.addEventListener('mousedown', beginMouse)
    el.addEventListener('click', blockDragClick, true)
    el.addEventListener('touchstart', begin, { passive: true })
    // React의 기본 touchmove는 passive라서 브라우저의 당겨서 새로고침을 막을 수 없다.
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', cancel)
    return () => {
      detachMouse()
      el.removeEventListener('mousedown', beginMouse)
      el.removeEventListener('click', blockDragClick, true)
      el.removeEventListener('touchstart', begin)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', cancel)
    }
  }, [enabled])

  return (
    <div ref={scene} className="relative">
      {children}
      {enabled && (progress > 0 || hint) && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-1 left-1/2 z-40 -translate-x-1/2 text-white drop-shadow-md"
        >
          {progress > 0 ? (
            <PixelRefresh progress={progress} />
          ) : (
            <ChevronDown className="companion-pull-hint" size={26} strokeWidth={3} />
          )}
        </div>
      )}
    </div>
  )
}
