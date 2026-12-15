/**
 * 트리 화면에서 확대해 보여 준 배경을 기억해 두었다가, 랜딩으로 돌아올 때 줌아웃으로 이어 준다 (#238).
 * 화면을 옮길 때만 쓰는 메모리 값이라 새로고침하면 사라진다. 그래서 처음 들어온 랜딩은 줌아웃 없이 그대로 보인다
 */
let zoomedSceneLeft = false

/** 트리 화면이 배경을 확대해 보여 줬다고 기록한다 */
export function markSceneZoomed(): void {
  zoomedSceneLeft = true
}

/** 직전 화면에서 확대된 배경을 보여 줬는지 (기록은 그대로 둔다) */
export function wasSceneZoomed(): boolean {
  return zoomedSceneLeft
}

/** 줌아웃을 시작했으니 기록을 지운다 */
export function clearSceneZoomed(): void {
  zoomedSceneLeft = false
}
