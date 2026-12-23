/**
 * 흐려지는 부분의 높이. 기본은 24px이고, 요소에 `[--fog-size:40px]`처럼 줘서 바꾼다
 */
const FOG_SIZE = 'var(--fog-size, 24px)'

/**
 * 스크롤바 대신, 더 볼 내용이 있는 쪽 가장자리를 흐리게 한다 (#349). 스크롤되는 요소에
 * `scroll-fog` 클래스(index.css)와 함께 ref로 넘긴다. 내용이 다 보이면 흐려지지 않는다.
 * 돌려주는 함수는 감시를 멈춘다 (React 19 ref 정리 함수)
 */
export function scrollFog(element: HTMLElement | null, onOverflow?: (visible: boolean) => void) {
  if (!element) return

  const update = () => {
    const { scrollTop, scrollHeight, clientHeight } = element
    // 확대한 화면에서는 소수점 때문에 끝까지 내려도 1px 안쪽이 남을 수 있다
    const above = scrollTop > 1
    const below = scrollHeight - clientHeight - scrollTop > 1
    element.toggleAttribute('data-more-below', below)
    onOverflow?.(above || below)
    element.style.setProperty('--fog-top', above ? FOG_SIZE : '0px')
    element.style.setProperty('--fog-bottom', below ? FOG_SIZE : '0px')
  }

  update()
  element.addEventListener('scroll', update, { passive: true })
  // 이미지가 늦게 불러와져 높이가 바뀌는 경우. load는 위로 전달되지 않아 캡처 단계에서 듣는다
  element.addEventListener('load', update, true)
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : undefined
  resize?.observe(element)
  const mutation = new MutationObserver(update)
  mutation.observe(element, { childList: true, subtree: true, characterData: true })

  return () => {
    element.removeEventListener('scroll', update)
    element.removeEventListener('load', update, true)
    resize?.disconnect()
    mutation.disconnect()
  }
}
