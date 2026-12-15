/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 테스트는 frontend/에서 실행한다 (pnpm test)
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf-8')

/** 선택자로 시작하는 CSS 규칙 한 블록의 안쪽 */
function rule(selectorStart: string): string {
  const at = css.indexOf(selectorStart)
  if (at < 0) throw new Error(`규칙이 없습니다: ${selectorStart}`)
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at))
}

describe('글자 선택·끌기 방지 (#218)', () => {
  it('화면 전체의 글자는 선택할 수 없고 길게 눌러도 메뉴가 뜨지 않는다', () => {
    const body = rule('  body {')
    expect(body).toMatch(/user-select:\s*none/)
    expect(body).toMatch(/-webkit-user-select:\s*none/)
    expect(body).toMatch(/-webkit-touch-callout:\s*none/)
  })

  it('입력창과 텍스트 에디터는 선택·입력할 수 있다 (Safari 포함)', () => {
    const editable = rule("  input,\n  textarea,\n  [contenteditable='true'] {")
    expect(editable).toMatch(/user-select:\s*text/)
    expect(editable).toMatch(/-webkit-user-select:\s*text/)
  })

  it('이미지와 링크는 끌어 옮길 수 없다', () => {
    expect(rule('  img,\n  a {')).toMatch(/-webkit-user-drag:\s*none/)
  })
})
