import { useQuery } from '@tanstack/react-query'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { reportUniteLetter, uniteLetterQuery } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { ReportButton } from '@/components/report/ReportButton'
import { ContentDialog } from '@/components/common/ContentDialog'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { strings } from '@/config/strings'
import { formatDateTime } from '@/lib/time'

interface UniteLetterDialogProps {
  letterId: number
  loggedIn: boolean
  onClose: () => void
}

/** 공개 후 우표를 눌러 편지를 연다. 편지지에는 전신 이미지를 보여 준다 (명세 7장) */
export function UniteLetterDialog({ letterId, loggedIn, onClose }: UniteLetterDialogProps) {
  const letter = useQuery(uniteLetterQuery(letterId))
  useTrackOnce('reveal_open', { letter_kind: 'unite' }, letter.isSuccess)

  return (
    <ContentDialog onClose={onClose} className="items-center">
      {letter.data ? (
        <>
          <PixelImage
            src={letter.data.uniteCharacter.imageUrl}
            alt={letter.data.uniteCharacter.name}
            width={128}
            height={128}
            scale={1}
            smooth
            className="max-h-32 w-auto object-contain"
          />
          <DialogHeader>
            <DialogTitle className="text-lg">
              {strings.unite.letterFrom(letter.data.nickname)}
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="w-full overflow-y-auto text-base leading-relaxed break-words whitespace-pre-wrap text-foreground select-text">
            {letter.data.content}
          </DialogDescription>
          <p className="self-end text-xs text-muted-foreground">
            {formatDateTime(letter.data.createdAt)}
          </p>
          <ReportButton
            report={() => reportUniteLetter(letterId)}
            loggedIn={loggedIn}
            returnTo="/unite-tree"
          />
        </>
      ) : (
        <DialogHeader>
          <DialogTitle className="text-lg">
            {letter.isError ? strings.unite.loadFailed : strings.common.loading}
          </DialogTitle>
          <DialogDescription className="sr-only">{strings.unite.title}</DialogDescription>
        </DialogHeader>
      )}
    </ContentDialog>
  )
}
