import { ReportButton } from '@/components/report/ReportButton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { strings } from '@/config/strings'

interface LockedLetterDialogProps {
  nickname: string
  /** 신고 호출. 포켓몬 편지와 유나이트 편지가 각자 넘긴다 */
  report: () => Promise<void>
  loggedIn: boolean
  /** 비로그인일 때 로그인을 마치고 돌아올 화면 */
  returnTo: string
  onClose: () => void
}

/**
 * 공개 전에 장식을 눌렀을 때. 내용은 열 수 없지만 닉네임만 보고 신고할 수 있다 (US-16 E3, POL-PUB-06)
 */
export function LockedLetterDialog({
  nickname,
  report,
  loggedIn,
  returnTo,
  onClose,
}: LockedLetterDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex flex-col items-center gap-3 text-center sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">{strings.pokemonTree.lockedTitle(nickname)}</DialogTitle>
          <DialogDescription>{strings.pokemonTree.lockedMessage}</DialogDescription>
        </DialogHeader>
        <ReportButton report={report} loggedIn={loggedIn} returnTo={returnTo} />
      </DialogContent>
    </Dialog>
  )
}
