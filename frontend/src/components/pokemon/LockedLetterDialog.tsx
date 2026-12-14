import { ReportButton } from '@/components/report/ReportButton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { reportPublicLetter } from '@/api/queries'
import { strings } from '@/config/strings'

interface LockedLetterDialogProps {
  dexNo: number
  letterId: number
  nickname: string
  loggedIn: boolean
  onClose: () => void
}

/**
 * 공개 전에 장식을 눌렀을 때. 내용은 열 수 없지만 닉네임만 보고 신고할 수 있다 (US-16 E3, POL-PUB-06)
 */
export function LockedLetterDialog({
  dexNo,
  letterId,
  nickname,
  loggedIn,
  onClose,
}: LockedLetterDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex flex-col items-center gap-3 text-center sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">{strings.pokemonTree.lockedTitle(nickname)}</DialogTitle>
          <DialogDescription>{strings.pokemonTree.lockedMessage}</DialogDescription>
        </DialogHeader>
        <ReportButton
          report={() => reportPublicLetter(letterId)}
          loggedIn={loggedIn}
          returnTo={`/pokemon/${dexNo}`}
        />
      </DialogContent>
    </Dialog>
  )
}
