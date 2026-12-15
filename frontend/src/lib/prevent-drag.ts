/**
 * 이미지·링크·글자를 끌어 옮기지 못하게 한다. CSS(`-webkit-user-drag`, `user-select`)가 먹지 않는 브라우저(Firefox 등)를 위한 안전장치다.
 * 입력창·텍스트 에디터와 편지 내용(`select-text`) 안에서 시작한 끌기는 막지 않는다 (글자 끌어 옮기기, 선택 영역 끌기) (#218)
 */
const DRAGGABLE_AREA = 'input, textarea, [contenteditable="true"], .select-text'

export function preventDragOutsideEditable(target: Document | HTMLElement = document): () => void {
  const onDragStart = (event: Event) => {
    const source = event.target instanceof Element ? event.target : null
    if (source?.closest(DRAGGABLE_AREA)) return
    event.preventDefault()
  }
  target.addEventListener('dragstart', onDragStart)
  return () => target.removeEventListener('dragstart', onDragStart)
}
