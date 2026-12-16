import { useQuery } from '@tanstack/react-query'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { publicLetterQuery, reportPublicLetter } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { ReportButton } from '@/components/report/ReportButton'
import { ContentDialog } from '@/components/common/ContentDialog'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { formatDateTime } from '@/lib/time'

interface PublicLetterDialogProps {
  dexNo: number
  letterId: number
  loggedIn: boolean
  onClose: () => void
}

/** 공개 후 공용 트리의 장식을 눌러 편지 하나를 연다 (US-16, 명세 6장 "편지 열기") */
export function PublicLetterDialog({
  dexNo,
  letterId,
  loggedIn,
  onClose,
}: PublicLetterDialogProps) {
  const letter = useQuery(publicLetterQuery(dexNo, letterId))
  useTrackOnce('reveal_open', { letter_kind: 'public' }, letter.isSuccess)

  return (
    <ContentDialog onClose={onClose}>
      {letter.data ? (
        <>
          <DialogHeader className="flex-row items-center gap-2">
            <PixelImage
              src={letter.data.ball.imageUrl}
              alt={letter.data.ball.name}
              width={spriteSize.ball.width}
              height={spriteSize.ball.height}
              scale={2}
            />
            <DialogTitle className="text-lg">
              {letter.data.mine && (
                <span aria-hidden className="mr-1 text-primary">
                  ★
                </span>
              )}
              {strings.pokemonTree.letterFrom(letter.data.nickname)}
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="overflow-y-auto text-base leading-relaxed break-words whitespace-pre-wrap text-foreground select-text">
            {letter.data.content}
          </DialogDescription>
          <p className="text-right text-xs text-muted-foreground">
            {formatDateTime(letter.data.createdAt)}
          </p>
          <ReportButton
            report={() => reportPublicLetter(letterId)}
            loggedIn={loggedIn}
            returnTo={`/pokemon/${dexNo}`}
          />
        </>
      ) : (
        <DialogHeader>
          <DialogTitle className="text-lg">
            {letter.isError ? strings.pokemonTree.letterLoadFailed : strings.common.loading}
          </DialogTitle>
          <DialogDescription className="sr-only">{strings.pokemonTree.findTitle}</DialogDescription>
        </DialogHeader>
      )}
    </ContentDialog>
  )
}
