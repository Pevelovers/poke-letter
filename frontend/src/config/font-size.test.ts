/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 테스트는 frontend/에서 실행한다 (pnpm test)
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf-8')

/** `@theme { ... }` 블록(inline 아님)에서 변수 값 */
function themeValue(name: string): string {
  const start = css.indexOf('@theme {')
  const block = css.slice(start, css.indexOf('}', start))
  const found = new RegExp(`${name}:\\s*([^;]+);`).exec(block)
  if (!found) throw new Error(`글자 크기 변수가 없습니다: ${name}`)
  return found[1].trim()
}

describe('글자 크기 (#219)', () => {
  it('한 단계(2px) 줄였다: sm 12, base 14, lg 16, xl 18, 2xl 22', () => {
    const px = (name: string) => parseFloat(themeValue(name)) * 16
    expect(px('--text-sm')).toBe(12)
    expect(px('--text-base')).toBe(14)
    expect(px('--text-lg')).toBe(16)
    expect(px('--text-xl')).toBe(18)
    expect(px('--text-2xl')).toBe(22)
  })

  it('크기를 정하지 않은 본문은 text-base(14px)다', () => {
    const at = css.indexOf('  body {')
    const body = css.slice(at, css.indexOf('}', at))
    expect(body).toMatch(/font-size:\s*var\(--text-base\)/)
    expect(body).toMatch(/line-height:\s*var\(--text-base--line-height\)/)
  })

  it('터치 기기의 입력창·텍스트 에디터는 16px다 (iOS 확대 방지)', () => {
    const at = css.indexOf('@media (hover: none) and (pointer: coarse)')
    expect(at).toBeGreaterThan(0)
    const block = css.slice(at)
    expect(block).toMatch(/input,\s*textarea,\s*select\s*{\s*font-size:\s*16px/)
  })
})
