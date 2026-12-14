import type { Decoration } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

interface OrnamentProps {
  decoration: Decoration
  scale: 1 | 2 | 3 | 4
  onClick?: () => void
}

/**
 * 트리에 달린 장식 하나와 보낸 사람 닉네임. 공개 전후 모두 볼을 달고, 이로치가 든 볼은 반짝인다 (#70, #72).
 * 공개 후 담긴 포켓몬은 볼을 눌렀을 때와 열린 편지지에서 보여 준다.
 */
export function Ornament({ decoration, scale, onClick }: OrnamentProps) {
  const content = (
    <>
      <Sparkle active={decoration.shiny}>
        <PixelImage
          src={decoration.ball.imageUrl}
          alt={decoration.ball.name}
          width={spriteSize.ball.width}
          height={spriteSize.ball.height}
          scale={scale}
        />
      </Sparkle>
      {/* 닉네임은 최대 10자(POL-MSG-02)라 줄이지 않고 한 줄로 다 보여 준다. 볼 아래에 살짝 겹쳐 둔다 */}
      <span className="relative z-10 -mt-2 rounded-full bg-background/45 px-1.5 font-game text-base leading-5 whitespace-nowrap text-foreground">
        {decoration.unreadReply && (
          <span aria-hidden className="mr-0.5 text-destructive">
            ●
          </span>
        )}
        {decoration.mine && (
          <span aria-hidden className="mr-0.5 text-primary">
            ★
          </span>
        )}
        {decoration.nickname}
      </span>
    </>
  )

  const label = `${decoration.nickname}의 장식${decoration.shiny ? ` (${strings.picker.shinyBadge})` : ''}${decoration.mine ? ` (${strings.pokemonTree.mine})` : ''}${decoration.unreadReply ? ` (${strings.reply.unread})` : ''}`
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
      onClick={onClick}
      aria-label={label}
      className="flex flex-col items-center transition-transform active:scale-95"
    >
      {content}
    </button>
  )
}
