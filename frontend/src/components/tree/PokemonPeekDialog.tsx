import type { Decoration } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

/**
 * 공개 후 방문자가 볼을 누르면 담긴 포켓몬 스프라이트(이로치면 이로치)와 이름을 보여 준다 (#72).
 * 메시지 내용은 트리 주인만 읽는다
 */
export function PokemonPeekDialog({
  decoration,
  onClose,
}: {
  decoration: Decoration
  onClose: () => void
}) {
  const { character } = decoration
  if (!character) return null
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex flex-col items-center gap-3 text-center sm:max-w-sm">
        <Sparkle active={decoration.shiny}>
          <span className="relative -my-2 block size-28 overflow-hidden">
            <PixelImage
              src={character.imageUrl}
              alt={character.name}
              width={spriteSize.pokemon.width}
              height={spriteSize.pokemon.height}
              scale={1}
              smooth
              className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-125"
            />
          </span>
        </Sparkle>
        <DialogHeader>
          <DialogTitle className="text-lg">
            {decoration.shiny ? strings.peek.shinyName(character.name) : character.name}
          </DialogTitle>
          <DialogDescription>{strings.peek.from(decoration.nickname)}</DialogDescription>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">{strings.peek.hint}</p>
      </DialogContent>
    </Dialog>
  )
}
