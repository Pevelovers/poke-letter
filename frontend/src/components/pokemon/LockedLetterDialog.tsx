import { ReportButton } from '@/components/report/ReportButton'
import { ContentDialog } from '@/components/common/ContentDialog'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { strings } from '@/config/strings'

interface LockedLetterDialogProps {
  nickname: string
  privateLetter?: boolean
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
  privateLetter,
  report,
  loggedIn,
  returnTo,
  onClose,
}: LockedLetterDialogProps) {
  return (
    <ContentDialog onClose={onClose} className="items-center text-center">
      <DialogHeader>
        <DialogTitle className="text-lg">{strings.pokemonTree.lockedTitle(nickname)}</DialogTitle>
        <DialogDescription>
          {privateLetter ? '쓴 사람만 볼 수 있는 편지예요.' : strings.pokemonTree.lockedMessage}
        </DialogDescription>
      </DialogHeader>
      <ReportButton report={report} loggedIn={loggedIn} returnTo={returnTo} />
    </ContentDialog>
  )
}
