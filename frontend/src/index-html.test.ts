import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { strings } from '@/config/strings'

import { OG_PAGES, withDescription } from '../og-pages'

/** 링크 미리보기(OG) 메타 태그 (#268). 테스트는 frontend/에서 실행하므로 index.html은 현재 폴더에 있다 */
const html = readFileSync(join(process.cwd(), 'index.html'), 'utf-8')

/** `<meta property|name="키" content="값" />`의 값. BE가 같은 형식으로 읽고 대체한다 */
function meta(key: string): string | undefined {
  const match = html.match(
    new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]*)"\\s*/?>`),
  )
  return match?.[1]
}

describe('index.html 링크 미리보기 (#268)', () => {
  it('제목에 서비스 이름과 부제를 함께 쓴다. 부제는 화면의 부제와 같다', () => {
    const subtitle = strings.subtitle.replace(/^—\s*/, '')

    expect(meta('og:title')).toBe(`PokéLetter — ${subtitle}`)
    expect(meta('og:site_name')).toBe('PokéLetter')
  })

  it('썸네일은 절대 주소의 800×400 이미지이고, 큰 카드로 보여 준다', () => {
    expect(meta('og:image')).toBe('https://pokeletter.duckdns.org/art-temp/og-image.jpg')
    expect(meta('og:image:width')).toBe('800')
    expect(meta('og:image:height')).toBe('400')
    expect(meta('twitter:card')).toBe('summary_large_image')
  })

  it('설명이 있고, og:description과 description이 같다', () => {
    expect(meta('og:description')).toBeTruthy()
    expect(meta('description')).toBe(meta('og:description'))
    expect(meta('og:type')).toBe('website')
    expect(meta('og:locale')).toBe('ko_KR')
  })

  it('미리보기 태그는 한 벌씩만 있다', () => {
    for (const key of ['og:title', 'og:description', 'og:image', 'twitter:card', 'description']) {
      const count = html.split(new RegExp(`(?:property|name)="${key}"`)).length - 1
      expect(count, key).toBe(1)
    }
  })
})

describe('유나이트·포켓몬 트리의 링크 미리보기', () => {
  it('제목과 이미지는 두고 설명만 바꾼다', () => {
    for (const { description } of OG_PAGES) {
      const page = withDescription(html, description)

      expect(page.split(`content="${description}"`)).toHaveLength(3)
      expect(page).toContain(`content="${meta('og:title')}"`)
      expect(page).toContain(`content="${meta('og:image')}"`)
    }
  })
})
