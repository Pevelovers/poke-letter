import type { Decoration, PublicLetterDecoration } from '@/api/types'

/** 공용 편지 장식을 트리 장면이 그리는 장식 모양으로 바꾼다. 공용 트리에는 이로치·포켓몬이 없다 */
export function toPublicDecoration(letter: PublicLetterDecoration): Decoration {
  return {
    messageId: letter.letterId,
    nickname: letter.nickname,
    ball: letter.ball,
    shiny: false,
    character: null,
    createdAt: letter.createdAt,
    mine: letter.mine,
  }
}
