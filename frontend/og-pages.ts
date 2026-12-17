import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/**
 * 링크 미리보기 설명이 다른 화면. 미리보기 봇은 JavaScript를 실행하지 않아 빌드 때 HTML을 따로 만든다.
 * 파일을 어느 주소에서 내려줄지는 deploy/Caddyfile이 정한다. 제목과 이미지는 index.html 그대로다
 */
export const OG_PAGES = [
  { file: 'unite-tree.html', description: '바이바이, 포켓몬 유나이트!' },
  { file: 'pokemon.html', description: '모험을 함께한 동료에게 마음을 전하세요' },
] as const

/** `description`과 `og:description` 태그의 값만 바꾼다 */
export function withDescription(html: string, description: string): string {
  return html.replace(
    /(<meta\s+(?:name="description"|property="og:description")\s+content=")[^"]*(")/g,
    (_, head: string, tail: string) => `${head}${description}${tail}`,
  )
}

export function ogPages(): Plugin {
  let outDir = ''
  return {
    name: 'og-pages',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
    },
    async closeBundle() {
      const html = await readFile(join(outDir, 'index.html'), 'utf-8')
      for (const { file, description } of OG_PAGES) {
        await writeFile(join(outDir, file), withDescription(html, description))
      }
    },
  }
}
