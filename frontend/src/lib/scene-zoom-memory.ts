/**
 * 트리 화면에서 확대해 보여 준 배경을 기억해 두었다가, 랜딩으로 돌아올 때 줌아웃으로 이어 준다 (#238).
 * 화면을 옮길 때만 쓰는 메모리 값이라 새로고침하면 사라진다. 그래서 처음 들어온 랜딩은 줌아웃 없이 그대로 보인다
 */
let zoomedSceneLeft = false
/** 그 화면에서 트리 아래에 놓았던 것(대화상자)의 높이(px). 트리 자리와 크기가 달라져서 같이 기억한다 (#289) */
let leftBottomInset = 0

/** 트리 화면이 배경을 확대해 보여 줬다고 기록한다 */
export function markSceneZoomed(bottomInset = 0): void {
  zoomedSceneLeft = true
  leftBottomInset = bottomInset
}

/** 직전 화면에서 확대된 배경을 보여 줬는지 (기록은 그대로 둔다) */
export function wasSceneZoomed(): boolean {
  return zoomedSceneLeft
}

/** 직전 트리 화면에서 트리 아래에 놓았던 것의 높이(px). 줌아웃은 그 자리에서 시작한다 */
export function zoomedSceneBottomInset(): number {
  return leftBottomInset
}

/** 줌아웃을 시작했으니 기록을 지운다 */
export function clearSceneZoomed(): void {
  zoomedSceneLeft = false
  leftBottomInset = 0
}
