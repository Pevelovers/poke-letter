import { formatDateTime } from '@/lib/time'

/**
 * 이미지로 저장할 편지 (#151). 편지 창의 핵심 내용만 담는다: 위쪽 포켓몬 그림, 제목, 제목 아래 한 줄, 본문, 보낸 시각.
 * 닫기·신고·삭제 같은 버튼과 화면 배경은 담지 않는다
 */
export interface LetterImage {
  id: number
  /** 파일 이름에 넣는 편지 종류 */
  kind: 'received' | 'sent' | 'reply'
  /** 제목. 예: "이슬의 편지", "지라치에게 보낸 편지", "지라치의 답장" */
  title: string
  /** 제목 아래 한 줄. 예: 색이 다른 포켓몬 이름, "보낸 사람 하늘" */
  subtitle?: string
  /** 본문. HTML로 해석하지 않고 글자 그대로 그린다 */
  content: string
  /** 보낸 시각(ISO-8601). 이미지 아래에 서울 기준으로 적는다 */
  date: string
  /** 위쪽에 그릴 포켓몬 그림. 불러오지 못하면 그림 없이 저장할지 묻는다 */
  imageUrl?: string
}

/** 이미지 너비(CSS px). 모바일 화면 폭에 맞춰 읽기 쉽게 하고, 실제 픽셀은 `scale`배로 그린다 */
const WIDTH = 360
const PADDING = 17
const TEXT_WIDTH = WIDTH - PADDING * 2
const SPRITE_SIZE = 62
/**
 * 글자 크기. 한글 도트 글꼴(Pixel Hangul)은 12칸 격자라, 3배로 그릴 때 한 칸이 정수 픽셀이 되는 4의 배수로 둔다
 * (16px → 칸마다 4px, 20px → 5px). 그래야 글자 획 굵기가 고르다
 */
const BODY_SIZE = 16
const LINE_HEIGHT = 24
const TITLE_SIZE = 16
const SMALL_SIZE = 12

/** 편지 창과 같은 게임 글꼴 (index.css의 --font-game). 한글 완성형은 Pixel Hangul에 모두 있고, 이모지는 기기 글꼴이 그린다 */
const GAME_FONT = "'Pokemon DPPt', 'Pixel Hangul', sans-serif"

const COLORS = {
  inset: '#e1dcca',
  paper: '#fffdf5',
  border: '#606768',
  text: '#292d32',
  muted: '#606768',
  accent: '#955620',
  line: '#e5e8df',
  rule: '#d9d4c4',
} as const

/**
 * 모바일 브라우저가 그릴 수 있는 캔버스 한도 안에서 가장 선명한 배율. iOS Safari는 면적 약 1,670만 픽셀,
 * 다른 브라우저도 한 변 16,384px 정도가 한도라 줄바꿈이 아주 많은 편지는 배율을 낮춰 한 장에 담는다
 */
export function imageScale(height: number): number {
  return Math.max(1, Math.min(3, Math.sqrt(16_000_000 / (WIDTH * height)), 16_000 / height))
}

/** 글자 하나하나(이모지·자모 조합 포함)로 나눈다. `Intl.Segmenter`가 없는 브라우저는 코드 포인트로 나눈다 */
function graphemes(text: string): string[] {
  if (typeof Intl.Segmenter === 'function') {
    return Array.from(
      new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(text),
      (s) => s.segment,
    )
  }
  return Array.from(text)
}

/**
 * 본문을 `width` 안에 들어가는 줄로 나눈다. 편지의 줄바꿈과 빈 줄은 그대로 두고, 되도록 띄어쓰기에서 끊으며,
 * 한 단어가 한 줄보다 길면 글자 단위로 끊는다. 줄 끝 공백은 지운다
 */
export function wrapText(measure: (text: string) => number, text: string, width: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    let line = ''
    for (const word of paragraph.split(/(\s+)/)) {
      if (word === '') continue
      if (measure(line + word) <= width) {
        line += word
      } else if (/^\s+$/.test(word)) {
        // 줄 끝에서 넘치는 공백은 다음 줄 앞으로 넘기지 않는다
        lines.push(line)
        line = ''
      } else if (line.trim() !== '' && measure(word) <= width) {
        lines.push(line.trimEnd())
        line = word
      } else {
        for (const char of graphemes(word)) {
          if (line !== '' && measure(line + char) > width) {
            lines.push(line.trimEnd())
            line = char
          } else {
            line += char
          }
        }
      }
    }
    lines.push(line.trimEnd())
  }
  return lines
}

/** 그림을 CORS로 불러온다. 실패하거나 5초 안에 오지 않으면 null을 반환한다 (캔버스가 오염되면 저장할 수 없다) */
async function loadImage(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.decoding = 'async'
  image.src = src
  const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 5000))
  return Promise.race([
    image.decode().then(
      () => image,
      () => null,
    ),
    timeout,
  ])
}

/** 글꼴을 미리 불러온다. 실패해도 대체 글꼴로 그린다 */
async function loadFonts(letter: LetterImage) {
  if (!document.fonts?.load) return
  await Promise.all([
    document.fonts.load(`${TITLE_SIZE}px ${GAME_FONT}`, letter.title + (letter.subtitle ?? '')),
    document.fonts.load(`${BODY_SIZE}px ${GAME_FONT}`, letter.content),
    document.fonts.load(`${SMALL_SIZE}px ${GAME_FONT}`, formatDateTime(letter.date)),
  ]).catch(() => undefined)
}

/** 저장할 파일 이름. 보낸 날(서울 기준)을 넣는다. 예: pokeletter-reply-20261225-25.png */
export function letterFileName(letter: Pick<LetterImage, 'kind' | 'date' | 'id'>): string {
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date(letter.date))
    .replaceAll('-', '')
  return `pokeletter-${letter.kind}-${day}-${letter.id}.png`
}

export class SpriteLoadError extends Error {}

/** 편지를 모바일에서 읽기 쉬운 세로 이미지(PNG)로 그린다. 외부 패키지 없이 브라우저 캔버스만 쓴다 */
export async function letterPng(letter: LetterImage): Promise<Blob> {
  const [sprite] = await Promise.all([loadImage(letter.imageUrl), loadFonts(letter)])
  if (letter.imageUrl && !sprite) throw new SpriteLoadError()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('NO_CANVAS')

  ctx.font = `${BODY_SIZE}px ${GAME_FONT}`
  const lines = wrapText((text) => ctx.measureText(text).width, letter.content, TEXT_WIDTH - 4)
  // 편지지와 같은 순서로 그리되 스크롤 영역은 본문 끝까지 펼친다.
  const headerTop = 9
  const headerHeight = 56
  const headerCenter = headerTop + headerHeight / 2
  const titleX = PADDING + (sprite ? headerHeight + 8 : 0)
  const titleWidth = WIDTH - PADDING - titleX
  const ruleTop = headerTop + headerHeight
  const bodyTop = ruleTop + 12
  const rows = Math.max(5, lines.length)
  const footerY = bodyTop + rows * LINE_HEIGHT + 18
  const height = footerY + 21

  const scale = imageScale(height)
  canvas.width = Math.round(WIDTH * scale)
  canvas.height = Math.round(height * scale)
  ctx.scale(scale, scale)

  ctx.fillStyle = COLORS.border
  ctx.fillRect(0, 0, WIDTH, height)
  ctx.fillStyle = COLORS.inset
  ctx.fillRect(3, 3, WIDTH - 6, height - 6)
  ctx.fillStyle = COLORS.paper
  ctx.fillRect(5, 5, WIDTH - 10, height - 10)

  if (sprite) {
    const ratio = SPRITE_SIZE / Math.max(sprite.naturalWidth, sprite.naturalHeight)
    const w = sprite.naturalWidth * ratio
    const h = sprite.naturalHeight * ratio
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(sprite, PADDING + (headerHeight - w) / 2, headerCenter - h / 2, w, h)
  }

  ctx.textBaseline = 'middle'
  ctx.fillStyle = COLORS.text
  ctx.font = `${TITLE_SIZE}px ${GAME_FONT}`
  ctx.fillText(letter.title, titleX, headerCenter - (letter.subtitle ? 11 : 0), titleWidth)
  if (letter.subtitle) {
    ctx.fillStyle = letter.kind === 'received' ? COLORS.accent : COLORS.muted
    ctx.fillText(letter.subtitle, titleX, headerCenter + 11, titleWidth)
  }

  ctx.fillStyle = COLORS.rule
  for (let x = PADDING; x < WIDTH - PADDING; x += 12) {
    ctx.fillRect(x, ruleTop, Math.min(6, WIDTH - PADDING - x), 2)
  }
  ctx.fillStyle = COLORS.line
  for (let row = 1; row <= rows; row++) {
    ctx.fillRect(PADDING, bodyTop + row * LINE_HEIGHT - 1, TEXT_WIDTH, 1)
  }
  ctx.fillStyle = COLORS.text
  ctx.font = `${BODY_SIZE}px ${GAME_FONT}`
  lines.forEach((line, index) =>
    ctx.fillText(line, PADDING + 2, bodyTop + (index + 0.5) * LINE_HEIGHT),
  )

  ctx.textAlign = 'right'
  ctx.fillStyle = COLORS.muted
  ctx.font = `${SMALL_SIZE}px ${GAME_FONT}`
  ctx.fillText(formatDateTime(letter.date), WIDTH - PADDING, footerY, TEXT_WIDTH)

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG_FAILED'))), 'image/png')
    } catch (error) {
      // 그림이 CORS 없이 그려져 캔버스가 오염되면 SecurityError가 난다
      reject(error)
    }
  })
}
