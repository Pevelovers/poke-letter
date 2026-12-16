/** 도트 버튼 색. 색 하나이거나 `linear-gradient(...)`다. 바탕을 따로 정하지 않으면 이 색으로 가득 채운다 */
export const pixelBorder = {
  /** 편지 보내기·편지 받기: 서비스 대표색 */
  primary: 'var(--primary)',
  /** 포켓몬 */
  red: '#E3350D',
  /** 친구 */
  green: '#2E9E4F',
  /** 포켓몬 유나이트: 왼쪽 주황, 오른쪽 보라 반반 */
  unite: 'linear-gradient(to right, #FB7A24 50%, #8346E5 50%)',
  /** 대화상자(`DialogFrame`)의 외곽선 색. 뒤로 버튼처럼 밝은 바탕 버튼의 테두리에 쓴다 */
  dialog: '#606868',
  /** 글 입력 칸(`PixelInput`)의 테두리 */
  input: '#5F6868',
} as const

/** 밝은 바탕 도트 버튼(뒤로)의 바탕색. 대화상자 글상자와 같다 */
export const pixelFill = '#F8F8F8'
