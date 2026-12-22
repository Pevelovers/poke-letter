import type { PokemonType } from '@/api/types'

/**
 * 화면에 쓰는 이미지 경로를 한곳에 모은다. 디자인을 바꿀 때 이 파일만 고친다.
 *
 * `public/art-temp/`의 이미지는 AI로 만든 임시본이라 저장소에 커밋하지 않는다(.gitignore).
 * 파일이 없어도 화면이 깨지지 않도록, 이 이미지를 쓰는 컴포넌트는 CSS 대체 표현을 함께 둔다.
 */
export const assets = {
  /**
   * 화면 전체 배경 (키우미집 마당, 낮·밤). 화면 폭에 맞추고 위쪽 기준으로 두며 남는 아래는 자른다.
   * 게임 그래픽이라 공개 저장소에 넣지 않는다. 운영은 서버 폴더에서 제공한다 (유나이트 이미지와 같은 방식)
   */
  /** 랜딩 장면 위쪽의 딜리버드 (도감 225). 다른 포켓몬처럼 PokéAPI 스프라이트를 쓴다 */
  delibird: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/225.png',
  delibirdShiny:
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/225.png',
  pageBackgroundDay: '/art-temp/page-bg-day.webp',
  pageBackgroundNight: '/art-temp/page-bg-night.webp',
  /**
   * 트리 그림 (나무 한 그루, 배경 투명). 게임 그래픽 기반이라 저장소에 넣지 않는다.
   * 파일이 없으면 트리 장면은 예전 눈 덮인 트리(treeSprite)로 그린다
   */
  tree: '/art-temp/tree-day.webp',
  /** 밤 트리 (서울 일몰 뒤). 낮 트리와 같은 모양에 어두운 색 */
  treeNight: '/art-temp/tree-night.webp',
  /** 포켓몬·볼 이미지를 불러오지 못했을 때 보여 주는 기본 오너먼트 (F-CHR-04) */
  defaultOrnament: '/art-temp/ornament-default.png',
} as const

/**
 * 본문 배경 이미지(키우미집 마당) 원본 크기 (낮 290×414). 화면 폭에 꽉 맞춰 그린다.
 * 밤 이미지는 해상도가 달라도(1050×1498) 같은 비율이라 폭에 맞추면 같은 자리에 놓인다
 */
export const pageBackground = { width: 290, height: 414 } as const

/** PokéAPI의 타입 번호 순서 (1 노말 … 18 페어리) */
const TYPE_ICON_ORDER: PokemonType[] = [
  'normal',
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'ice',
  'dragon',
  'dark',
  'fairy',
]

/** 타입 아이콘(스칼렛·바이올렛, 60×60). 포켓몬 이미지처럼 저장소에 넣지 않고 PokéAPI 주소를 그대로 쓴다 (POL-IP-03) */
export function typeIconUrl(type: PokemonType): string {
  const id = TYPE_ICON_ORDER.indexOf(type) + 1
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/types/generation-ix/scarlet-violet/small/${id}.png`
}

/** 출처 표기가 필요한 에셋. 글꼴은 개인정보 처리방침(/privacy) 맨 아래에 보여 준다 (#50, #207) */
export const credits = {
  dpptFont: {
    name: 'Pokemon DPPt',
    author: 'aztecwarrior28',
    url: 'https://fontstruct.com/fontstructions/show/1951915',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  /** 한글 글꼴. Mona12에서 일부 글자만 남기고 이름을 바꾼 파일이다 (public/fonts/pixel-hangul/, #207) */
  hangulFont: {
    name: 'Mona',
    author: 'Monad ABXY',
    url: 'https://monadabxy.com',
    license: 'SIL OFL 1.1',
    licenseUrl: 'https://openfontlicense.org',
  },
} as const

/**
 * 트리: 가문비나무(Large Spruce, Green_Teal, 눈 많음, CC0, public/art/tree/large-spruce/CREDITS.md).
 * 가로로 이어 붙인 27프레임 스프라이트시트를 넘기며 눈 애니메이션을 재생한다 (#41)
 */
export const treeSprite = {
  src: '/art/tree/large-spruce/high/spritesheet.png',
  frameWidth: 74,
  frameHeight: 129,
  frames: 27,
  /** 초당 프레임. 에디터에서 맞춘 값 */
  fps: 10,
  /** 화면 배율. 세로 3배, 가로는 폭을 넓히려고 3배의 120% (에디터에서 정함) */
  scale: 3,
  widthRatio: 1.2,
} as const

/** 도트 이미지 원본 크기(px). 화면에서는 정수 배율로만 키운다 */
export const spriteSize = {
  ball: { width: 30, height: 30 },
  pokemon: { width: 96, height: 96 },
} as const

/**
 * 포켓몬 발밑 그림자의 크기. 에디터(/editor)에서 맞춘 값이다 (#349).
 * 너비는 그림의 발 부분 폭에 비례한다. 색·흐림·점프 때의 변화는 index.css에 있다
 */
export const spriteShadow = {
  widthRatio: 0.7,
  minWidth: 22,
  maxWidth: 60,
  /** 너비 대비 두께 */
  flatness: 0.2,
  /** 발 위치에서 위아래로 옮기는 값(px) */
  offsetY: -1,
} as const
