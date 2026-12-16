import { track } from '@/lib/analytics'
import type { UniteDecoration } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { strings } from '@/config/strings'

/** 우표 얼굴 그림 한 변(px). 우표(index.css `.stamp`) 안의 이미지 칸을 채운다 */
const FACE = 50

/**
 * 유나이트 트리에 볼 대신 다는 장식: 주력 포켓몬 얼굴 우표 (TD-22). 볼도 게임 로고도 없다.
 * 우표 모양과 색은 index.css `.stamp`다. 트리 배율만큼 줄어 보이므로 크게 그린다.
 * 이미지를 못 불러오면 기본 오너먼트를 보여 준다 (POL-IP-03)
 */
export function UniteStamp({
  decoration,
  onClick,
}: {
  decoration: UniteDecoration
  /** 없으면 누를 수 없는 장식이다 (보낸 뒤 화면) */
  onClick?: () => void
}) {
  const label = strings.unite.stampLabel(decoration.nickname)
  const content = (
    <>
      <span className="drop-shadow-md">
        <span className="stamp flex items-center justify-center">
          <span className="flex size-[50px] items-center justify-center overflow-hidden border border-[#5F6868] bg-[#F8F8F8]">
            <PixelImage
              src={decoration.uniteCharacter.stampImageUrl}
              alt=""
              width={FACE}
              height={FACE}
              scale={1}
              smooth
              className="size-[50px] max-w-none shrink-0 object-cover"
            />
          </span>
        </span>
      </span>
      {/* 닉네임은 볼 장식처럼 우표 아래에 살짝 겹쳐 한 줄로 보여 준다 */}
      <span className="relative z-10 -mt-1 rounded-full bg-background/45 px-1.5 font-game text-base leading-5 whitespace-nowrap text-foreground">
        {decoration.nickname}
      </span>
    </>
  )
  if (!onClick) {
    return (
      <div className="flex flex-col items-center" aria-label={label}>
        {content}
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        track('ornament_click', { pokemon_dex_no: decoration.uniteCharacter.dexNo })
        onClick()
      }}
      aria-label={label}
      className="flex flex-col items-center transition-transform active:scale-95"
    >
      {content}
    </button>
  )
}
