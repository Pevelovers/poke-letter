import type { CSSProperties } from 'react'

import { assets } from '@/config/assets'

/** 배경 이미지에서 쓰는 가로 비율. 왼쪽 80%만 화면 폭에 맞추고 나머지 오른쪽은 잘라 낸다 */
export const USED_WIDTH_RATIO = 0.8
/** 배경 이미지에서 쓰는 세로 비율. 위쪽 60%만 쓰고 나머지 아래는 잘라 낸다 */
export const USED_HEIGHT_RATIO = 0.6

/** 배경 그림(키우미집 마당) 스타일. 서울 일출·일몰 기준으로 낮·밤 이미지를 바꾼다 (F-TRE-10) */
export function sceneBackgroundStyle(daytime: boolean): CSSProperties {
  return {
    backgroundImage: `url(${daytime ? assets.pageBackgroundDay : assets.pageBackgroundNight})`,
    backgroundSize: `${100 / USED_WIDTH_RATIO}% auto`,
    backgroundPosition: 'left top',
    backgroundRepeat: 'no-repeat',
  }
}
