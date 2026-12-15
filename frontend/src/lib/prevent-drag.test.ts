import { preventDragOutsideEditable } from '@/lib/prevent-drag'

function dragStart(element: Element): Event {
  const event = new Event('dragstart', { bubbles: true, cancelable: true })
  element.dispatchEvent(event)
  return event
}

describe('preventDragOutsideEditable', () => {
  let stop: () => void
  beforeEach(() => {
    document.body.innerHTML = `
      <p id="nickname">닉네임</p>
      <img id="ball" alt="볼" />
      <a id="link" href="/">링크</a>
      <textarea id="editor"></textarea>
      <input id="field" />
      <p id="letter" class="select-text">편지 내용</p>
    `
    stop = preventDragOutsideEditable()
  })
  afterEach(() => stop())

  it('이미지·링크·일반 글자는 끌어 옮길 수 없다', () => {
    for (const id of ['nickname', 'ball', 'link']) {
      expect(dragStart(document.getElementById(id)!).defaultPrevented).toBe(true)
    }
  })

  it('텍스트 에디터, 입력창, 편지 내용에서는 막지 않는다', () => {
    for (const id of ['editor', 'field', 'letter']) {
      expect(dragStart(document.getElementById(id)!).defaultPrevented).toBe(false)
    }
  })

  it('해제하면 더는 막지 않는다', () => {
    stop()
    expect(dragStart(document.getElementById('nickname')!).defaultPrevented).toBe(false)
  })
})
