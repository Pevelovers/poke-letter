/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { brotliDecompressSync } from 'node:zlib'

import { strings } from '@/config/strings'

// 테스트는 frontend/에서 실행한다 (pnpm test)
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf-8')
const fontPath = (file: string) => resolve(process.cwd(), 'public/fonts/pixel-hangul', file)

/** `@font-face { ... font-family: '이름' ... }` 블록 하나 */
function fontFace(family: string): string {
  const blocks = css.match(/@font-face\s*{[^}]*}/g) ?? []
  const block = blocks.find((item) => item.includes(`font-family: '${family}'`))
  if (!block) throw new Error(`@font-face가 없습니다: ${family}`)
  return block
}

describe('글꼴 설정 (#207)', () => {
  it('원스토어 모바일POP체와 외부 CDN(jsDelivr) 글꼴을 쓰지 않는다', () => {
    expect(css).not.toMatch(/OneStore|jsdelivr|ONE-Mobile-POP/i)
    expect(css).not.toContain('Geist')
    expect(JSON.stringify(strings.privacy)).not.toMatch(/jsDelivr|글꼴 전송/)
  })

  it('게임 문구 글꼴은 DPPt(한글 제외)가 먼저, 한글은 Pixel Hangul이 맡는다', () => {
    expect(css).toMatch(/--font-game:\s*'Pokemon DPPt',\s*'Pixel Hangul',\s*sans-serif/)
  })

  it('고지·약관(font-sans)은 시스템 글꼴이다', () => {
    expect(css).toMatch(/--font-sans:\s*var\(--font-system\)/)
    expect(css).toMatch(/--font-system:\s*system-ui/)
  })

  it('DPPt는 한글을 빼고 size-adjust 120%로 그린다', () => {
    const dppt = fontFace('Pokemon DPPt')
    expect(dppt).toMatch(/size-adjust:\s*120%/)

    const range = /unicode-range:\s*([^;]+);/.exec(dppt)?.[1] ?? ''
    const covers = (codePoint: number) =>
      range.split(',').some((part) => {
        const [from, to = from] = part.trim().replace(/U\+/g, '').split('-')
        return codePoint >= parseInt(from, 16) && codePoint <= parseInt(to, 16)
      })
    // 한글 자모·호환 자모·완성형은 Pixel Hangul 몫이다
    for (const hangul of [0x1100, 0x3131, 0x314e, 0xac00, 0xd7a3])
      expect(covers(hangul)).toBe(false)
    // 영문·숫자·기호·악센트·가나는 DPPt가 맡는다
    for (const other of [0x41, 0x39, 0x21, 0xe9, 0x3042]) expect(covers(other)).toBe(true)
  })

  it('Pixel Hangul 파일과 라이선스 파일이 저장소에 있다', () => {
    for (const file of ['pixel-hangul.woff2', 'readme.txt', 'LICENSE-mona.txt']) {
      expect(existsSync(fontPath(file))).toBe(true)
    }
    expect(fontFace('Pixel Hangul')).toContain('/fonts/pixel-hangul/pixel-hangul.woff2')
  })
})

/** WOFF2에서 name·cmap 표를 읽는다 (이 두 표는 변환되지 않는다). 글꼴 파일을 만지지 않고 읽기만 한다 */
function readWoff2Tables(buffer: Buffer): { name: Buffer; cmap: Buffer } {
  const tags = [
    'cmap',
    'head',
    'hhea',
    'hmtx',
    'maxp',
    'name',
    'OS/2',
    'post',
    'cvt ',
    'fpgm',
    'glyf',
    'loca',
    'prep',
    'CFF ',
    'VORG',
    'EBDT',
    'EBLC',
    'gasp',
    'hdmx',
    'kern',
    'LTSH',
    'PCLT',
    'VDMX',
    'vhea',
    'vmtx',
    'BASE',
    'GDEF',
    'GPOS',
    'GSUB',
  ]
  const numTables = buffer.readUInt16BE(12)
  const compressed = buffer.readUInt32BE(20)
  let pos = 48
  const base128 = () => {
    let value = 0
    for (let i = 0; i < 5; i++) {
      const byte = buffer[pos++]
      value = (value << 7) | (byte & 0x7f)
      if (!(byte & 0x80)) return value >>> 0
    }
    throw new Error('UIntBase128')
  }
  const entries: Array<{ tag: string; length: number }> = []
  for (let i = 0; i < numTables; i++) {
    const flags = buffer[pos++]
    const index = flags & 0x3f
    let tag = tags[index]
    if (index === 63) {
      tag = buffer.toString('latin1', pos, pos + 4)
      pos += 4
    }
    const transform = flags >> 6
    const original = base128()
    const transformed = tag === 'glyf' || tag === 'loca' ? transform === 0 : transform !== 0
    entries.push({ tag, length: transformed ? base128() : original })
  }
  const data = brotliDecompressSync(buffer.subarray(pos, pos + compressed))
  let offset = 0
  const found: Record<string, Buffer> = {}
  for (const entry of entries) {
    found[entry.tag] = data.subarray(offset, offset + entry.length)
    offset += entry.length
  }
  return { name: found['name'], cmap: found['cmap'] }
}

describe('Pixel Hangul 글꼴 파일 (#207)', () => {
  const { name, cmap } = readWoff2Tables(readFileSync(fontPath('pixel-hangul.woff2')))

  it('글꼴 이름에 예약명 "Mona"를 쓰지 않는다 (SIL OFL 1.1)', () => {
    const count = name.readUInt16BE(2)
    const stringBase = name.readUInt16BE(4)
    const names = new Map<number, string>()
    for (let i = 0; i < count; i++) {
      const at = 6 + i * 12
      const platform = name.readUInt16BE(at)
      const nameId = name.readUInt16BE(at + 6)
      const length = name.readUInt16BE(at + 8)
      const offset = name.readUInt16BE(at + 10)
      if (platform !== 3) continue
      const raw = name.subarray(stringBase + offset, stringBase + offset + length)
      names.set(nameId, Buffer.from(raw).swap16().toString('utf16le'))
    }
    // 1: 패밀리, 4: 전체 이름, 6: PostScript 이름
    for (const id of [1, 4, 6]) expect(names.get(id)).not.toMatch(/mona/i)
    expect(names.get(1)).toBe('PokeLetter Pixel Hangul')
    // 저작권(0)과 라이선스(13) 표기는 남겨 둔다
    expect(names.get(0)).toContain('Monad ABXY')
    expect(names.get(13)).toContain('SIL Open Font License')
  })

  it('한글 완성형 11,172자를 모두 가지고 있다', () => {
    const covered = new Set<number>()
    const tables = cmap.readUInt16BE(2)
    for (let i = 0; i < tables; i++) {
      const rec = 4 + i * 8
      const platform = cmap.readUInt16BE(rec)
      const encoding = cmap.readUInt16BE(rec + 2)
      const sub = cmap.readUInt32BE(rec + 4)
      if (!(platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10)))) continue
      if (cmap.readUInt16BE(sub) !== 4) continue
      const segX2 = cmap.readUInt16BE(sub + 6)
      const endBase = sub + 14
      const startBase = endBase + segX2 + 2
      const deltaBase = startBase + segX2
      const rangeBase = deltaBase + segX2
      for (let s = 0; s < segX2 / 2; s++) {
        const end = cmap.readUInt16BE(endBase + s * 2)
        const start = cmap.readUInt16BE(startBase + s * 2)
        const delta = cmap.readInt16BE(deltaBase + s * 2)
        const rangeOffset = cmap.readUInt16BE(rangeBase + s * 2)
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let glyph: number
          if (rangeOffset === 0) glyph = (c + delta) & 0xffff
          else {
            glyph = cmap.readUInt16BE(rangeBase + s * 2 + rangeOffset + (c - start) * 2)
            if (glyph !== 0) glyph = (glyph + delta) & 0xffff
          }
          if (glyph !== 0) covered.add(c)
        }
      }
    }
    let hangul = 0
    for (let c = 0xac00; c <= 0xd7a3; c++) if (covered.has(c)) hangul++
    expect(hangul).toBe(11172)
    // 호환 자모(ㄱ~ㅣ)와 영문·악센트도 있다
    for (const c of [0x3131, 0x3163, 0x41, 0xe9]) expect(covered.has(c)).toBe(true)
  })
})
