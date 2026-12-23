import { useQuery } from '@tanstack/react-query'

import { useTrackOnce } from '@/hooks/useTrackOnce'
import { reportUniteLetter, uniteLetterQuery } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { ReportButton } from '@/components/report/ReportButton'
import { LetterBody, LetterDate, LetterDialog } from '@/components/common/LetterDialog'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { strings } from '@/config/strings'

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
    <LetterDialog
      letterKey={`unite:${letterId}`}
      onClose={onClose}
      className="items-center"
      error={letter.isError ? strings.unite.loadFailed : undefined}
    >
      {letter.data && (
        <>
          <div className="letter-heading">
            <PixelImage
              src={letter.data.uniteCharacter.imageUrl}
              alt={letter.data.uniteCharacter.name}
              width={128}
              height={128}
              scale={1}
              smooth
              className="max-h-14 max-w-14 object-contain"
            />
            <DialogHeader>
              <DialogTitle className="text-lg">
                {strings.unite.letterFrom(letter.data.nickname)}
              </DialogTitle>
            </DialogHeader>
          </div>
          <LetterBody>{letter.data.content}</LetterBody>
          <LetterDate value={letter.data.createdAt} />
          <ReportButton
            report={() => reportUniteLetter(letterId)}
            loggedIn={loggedIn}
            returnTo="/unite-tree"
          />
        </>
      )}
    </LetterDialog>
  )
}
