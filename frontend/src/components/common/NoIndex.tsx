/**
 * 검색 결과에 올라가지 않게 한다. React 19가 `<meta>`를 문서 head로 옮겨 준다.
 * 없는 주소·없는 트리처럼 보여 줄 내용이 없는 화면에 쓴다
 */
export function NoIndex() {
  return <meta name="robots" content="noindex" />
}
