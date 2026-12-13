import type { ReactNode } from 'react'

import { PrivacyContent } from '@/components/privacy/PrivacyContent'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { strings } from '@/config/strings'

/**
 * 처리방침을 화면 이동 없이 보여 주는 창. 입력 중인 닉네임을 잃지 않고,
 * 카카오톡 인앱 브라우저처럼 새 창이 어색한 환경에서도 그대로 돌아올 수 있다
 */
export function PrivacyDialog({ trigger }: { trigger: ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-h-[85svh] flex-col gap-3 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-system text-lg font-bold">
            {strings.privacy.title}
          </DialogTitle>
          <DialogDescription className="sr-only">{strings.privacy.intro}</DialogDescription>
        </DialogHeader>
        <div className="-mx-4 overflow-y-auto px-4 pb-2">
          <PrivacyContent headingLevel={3} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
