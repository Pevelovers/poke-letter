import { imageScale, letterFileName, wrapText } from '@/lib/letter-image'

/** 글자 하나를 1칸으로 잰다 */
const measure = (text: string) => Array.from(text).length

describe('편지 이미지 줄바꿈', () => {
  it('편지의 줄바꿈과 빈 줄을 그대로 둔다', () => {
    expect(wrapText(measure, '첫 줄\r\n\n셋째 줄', 10)).toEqual(['첫 줄', '', '셋째 줄'])
  })

  it('넘치면 띄어쓰기에서 끊고 줄 앞뒤 공백을 남기지 않는다', () => {
    expect(wrapText(measure, '메리 크리스마스 피카츄야   고마워', 6)).toEqual([
      '메리',
      '크리스마스',
      '피카츄야',
      '고마워',
    ])
  })

  it('한 줄보다 긴 단어는 글자 단위로 끊고, 이모지와 조합 글자를 자르지 않는다', () => {
    expect(wrapText(measure, 'ㅋㅋㅋㅋㅋㅋㅋ', 3)).toEqual(['ㅋㅋㅋ', 'ㅋㅋㅋ', 'ㅋ'])
    const family = '👨‍👩‍👧'
    const lines = wrapText((text) => text.length, family + family, family.length)
    expect(lines).toEqual([family, family])
  })

  it('HTML처럼 보이는 글도 글자 그대로 둔다', () => {
    expect(wrapText(measure, '<b>안녕</b>', 20)).toEqual(['<b>안녕</b>'])
  })
})

describe('편지 이미지 배율과 파일 이름', () => {
  it('보통 편지는 3배로, 아주 긴 편지는 모바일 캔버스 한도 안으로 낮춘다', () => {
    expect(imageScale(800)).toBe(3)
    const tall = 20_000
    const scale = imageScale(tall)
    expect(scale).toBeLessThan(3)
    expect(360 * scale * tall * scale).toBeLessThanOrEqual(16_000_000)
    expect(imageScale(100_000)).toBe(1)
  })

  it('보낸 날을 서울 기준으로 파일 이름에 넣는다', () => {
    expect(letterFileName({ kind: 'reply', id: 25, date: '2026-12-24T15:30:00Z' })).toBe(
      'pokeletter-reply-20261225-25.png',
    )
  })
})
