/** 도트 모서리 틀(대화상자, 도트 버튼)이 함께 쓰는 값과 clip-path 만들기 */

/** 도트 한 칸 크기(px). 외곽선 두께와 모서리 계단이 이 단위를 따른다 */
export const DOT = 3

/**
 * 모서리를 도트로 둥글게 깎는 clip-path. `profile[i]`는 위(아래)에서 i번째 도트 줄을 안쪽으로 몇 칸 들일지다.
 * 예: [4, 2, 1, 1]이면 4줄에 걸쳐 4·2·1·1칸씩 들어가 둥근 도트 모서리가 된다
 */
export function pixelCorners(profile: number[], dot = DOT): string {
  const px = (n: number) => `${n * dot}px`
  const end = (n: number) => `calc(100% - ${n * dot}px)`
  const rows = profile.length
  // 왼쪽 위 모서리를 위에서 아래로 따라가는 점들 (x는 들임, y는 줄)
  const topLeft: Array<[number, number]> = []
  profile.forEach((inset, row) => {
    topLeft.push([inset, row], [inset, row + 1])
  })
  topLeft.push([0, rows])
  const points = [
    ...topLeft.map(([x, y]) => `${px(x)} ${px(y)}`).reverse(), // 왼쪽 위: 아래 → 위
    ...topLeft.map(([x, y]) => `${end(x)} ${px(y)}`), // 오른쪽 위: 위 → 아래
    ...topLeft.map(([x, y]) => `${end(x)} ${end(y)}`).reverse(), // 오른쪽 아래: 아래 → 위 순서로 뒤집어 이어 그린다
    ...topLeft.map(([x, y]) => `${px(x)} ${end(y)}`), // 왼쪽 아래
  ]
  return `polygon(${points.join(', ')})`
}

/** 바깥 테두리 모서리 (4줄) */
export const OUTER_CORNER = [4, 2, 1, 1]
/** 흰 글상자 모서리. 테두리 두께가 모서리에서도 1도트로 이어지게 한 줄 덜 깎는다 */
export const INNER_CORNER = [2, 1]
