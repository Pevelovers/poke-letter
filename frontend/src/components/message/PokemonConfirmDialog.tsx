import { useEffect } from 'react'

import { track } from '@/lib/analytics'
import type { Character } from '@/api/types'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

export interface PokemonCandidate {
  character: Character
  /** 확인 창을 띄울 때 뽑은 이로치 당첨 결과 */
  shiny: boolean
}

interface PokemonConfirmDialogProps {
  candidate: PokemonCandidate | null
  onConfirm: (candidate: PokemonCandidate) => void
  onCancel: () => void
}

/** "이 아이를 맡길까?" 확인 창 (POL-CHR-11, F-CHR-07) */
export function PokemonConfirmDialog({
  candidate,
  onConfirm,
  onCancel,
}: PokemonConfirmDialogProps) {
  // 고르거나 랜덤으로 뽑아 색이 다른 포켓몬이 나오면 한 번 센다
  useEffect(() => {
    if (!candidate?.shiny) return
    const { dexNo, name } = candidate.character
    track('shiny_win', { pokemon_dex_no: dexNo, pokemon_name: name, source: 'choose' })
  }, [candidate])

  return (
    <ConfirmDialog
      open={candidate !== null}
      onClose={onCancel}
      header={
        candidate && (
          <>
            <Sparkle spriteSrc={candidate.character.shinyImageUrl} active={candidate.shiny}>
              <PixelImage
                src={
                  candidate.shiny ? candidate.character.shinyImageUrl : candidate.character.imageUrl
                }
                alt={candidate.character.name}
                width={spriteSize.pokemon.width}
                height={spriteSize.pokemon.height}
                scale={2}
                loading="eager"
              />
            </Sparkle>
            <AlertDialogDescription className="font-game text-2xl text-foreground">
              {candidate.shiny
                ? strings.picker.shinyName(candidate.character.name)
                : candidate.character.name}
            </AlertDialogDescription>
            <AlertDialogTitle className="text-xl font-normal">
              {strings.picker.confirmTitle}
            </AlertDialogTitle>
          </>
        )
      }
      cancelLabel={strings.picker.no}
      confirmLabel={strings.picker.yes}
      onConfirm={() => candidate && onConfirm(candidate)}
    />
  )
}
