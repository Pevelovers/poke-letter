/**
 * 트리 화면의 줌인 계산 (#234). 랜딩의 트리와 트리 화면의 트리 크기를 비교해, 배경 그림을 그 비율만큼 확대하는 값을 구한다.
 * 장면 상자(너비·높이)는 그대로 두고 그림만 `transform`으로 확대한다.
 */

/** 랜딩 트리의 배율과 가로 위치(0~1, 장면 왼쪽 기준). `LandingPage`가 쓴다 */
export const LANDING_TREE_SCALE = 0.5
export const LANDING_TREE_ANCHOR = 0.3
/**
 * 랜딩 트리 밑동이 장면 바닥에서 떨어진 거리(px): 장면 아래 여백 16 + 대화상자 약 70 + 간격 12 + 트리 밑동 띄움 32.
 * 대화상자 높이가 바뀌면 같이 맞춘다 (확대 기준점이 조금 어긋날 뿐 화면이 깨지지는 않는다)
 */
export const LANDING_TREE_BASE_FROM_BOTTOM = 130

/** 트리 장면(`TreeScene`)의 기본 높이(배율 1). 트리 밑동은 그 바닥에서 32px 위에 놓인다 */
export const TREE_SCENE_HEIGHT = 440
export const TREE_BASE_LIFT = 32
/** 장면 아래 여백 (`SceneBackground`의 pb-4) */
export const SCENE_PADDING_BOTTOM = 16
/** 트리 아래에 대화상자를 두는 장면에서 대화상자와 간격이 차지하는 높이(px): 대화상자 약 70 + 간격 12 */
export const SCENE_DIALOG_INSET = 82
/** 트리 화면 트리의 가장 큰 배율 */
const MAX_TREE_SCALE = 1

export interface TreeZoom {
  /** 트리 화면의 트리 배율. 장면 높이 안에 들어오도록 줄인다 */
  treeScale: number
  /** 배경 확대 배율 = 트리 화면 트리 / 랜딩 트리 */
  zoom: number
  /** 확대 기준점(랜딩 트리 밑동, 장면 안 px) */
  origin: { x: number; y: number }
  /** 이 화면 트리 밑동(장면 안 px). 트리 묶음이 놓이는 제 자리다 */
  target: { x: number; y: number }
  /** 확대한 뒤 기준점을 옮길 거리: 랜딩 트리 밑동 → 이 화면 트리 밑동 (장면 끝이 비지 않는 범위로 제한) */
  translate: { x: number; y: number }
}

/** 장면 너비·높이로 트리 배율과 배경 확대 값을 구한다. `bottomInset`은 트리 아래에 놓는 것(대화상자)의 높이다 */
export function treeZoomFor(sceneWidth: number, sceneHeight: number, bottomInset = 0): TreeZoom {
  const bottom = SCENE_PADDING_BOTTOM + bottomInset
  const treeScale = Math.min(
    MAX_TREE_SCALE,
    Math.max(0.3, (sceneHeight - bottom) / TREE_SCENE_HEIGHT),
  )
  const origin = {
    x: LANDING_TREE_ANCHOR * sceneWidth,
    y: sceneHeight - LANDING_TREE_BASE_FROM_BOTTOM,
  }
  const target = { x: sceneWidth / 2, y: sceneHeight - bottom - TREE_BASE_LIFT }
  const zoom = treeScale / LANDING_TREE_SCALE
  return {
    treeScale,
    zoom,
    origin,
    target,
    translate: {
      x: coverClamp(target.x - origin.x, origin.x, sceneWidth, zoom),
      y: coverClamp(target.y - origin.y, origin.y, sceneHeight, zoom),
    },
  }
}

/**
 * 확대한 그림이 장면 상자 양쪽 끝을 모두 덮도록 이동량을 제한한다.
 * 점 p는 확대·이동 뒤 `origin + (p - origin) × zoom + t`가 되므로, 시작(0)이 0 이하이고 끝(size)이 size 이상이어야 한다.
 * 좁은 화면은 확대가 작아 밑동을 정확히 맞추면 한쪽에 빈 곳이 생기므로, 그때는 밑동이 조금 덜 맞는다
 */
function coverClamp(t: number, origin: number, size: number, zoom: number): number {
  const max = origin * (zoom - 1)
  const min = -(size - origin) * (zoom - 1)
  return Math.min(max, Math.max(min, t))
}
