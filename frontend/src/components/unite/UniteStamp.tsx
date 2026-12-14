import type { UniteDecoration } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { strings } from '@/config/strings'

/** 우표 얼굴 그림 한 변(px) */
const FACE = 56

/**
 * 유나이트 트리의 장식: 주력 포켓몬 얼굴 우표 (TD-22). 볼도 게임 로고도 없다.
 * 우표 가장자리는 점선 테두리로 흉내 낸다 [제안] 디자인 확정 전 임시 모양이다.
 * 이미지를 못 불러오면 기본 오너먼트를 보여 준다 (POL-IP-03)
 */
export function UniteStamp({
  decoration,
  onClick,
}: {
  decoration: UniteDecoration
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={strings.unite.stampLabel(decoration.nickname)}
      className="flex min-w-0 flex-col items-center gap-1 transition-transform active:scale-95"
    >
      <span className="flex size-[72px] items-center justify-center rounded-sm border-[3px] border-dotted border-primary/40 bg-card p-1 shadow-sm">
        <PixelImage
          src={decoration.uniteCharacter.stampImageUrl}
          alt=""
          width={FACE}
          height={FACE}
          scale={1}
          smooth
          className="size-14 object-cover"
        />
      </span>
      <span className="w-full truncate text-center font-game text-base leading-5">
        {decoration.nickname}
      </span>
    </button>
  )
}
