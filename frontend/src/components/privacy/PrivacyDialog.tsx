import type { ReactNode } from 'react'

import { scrollFog } from '@/lib/scroll-fog'
import { PrivacyContent } from '@/components/privacy/PrivacyContent'
import { ContentDialog } from '@/components/common/ContentDialog'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { strings } from '@/config/strings'

/**
 * 처리방침을 화면 이동 없이 보여 주는 창. 입력 중인 닉네임을 잃지 않고,
 * 카카오톡 인앱 브라우저처럼 새 창이 어색한 환경에서도 그대로 돌아올 수 있다
 */
export function PrivacyDialog({ trigger }: { trigger: ReactNode }) {
  return (
    <ContentDialog trigger={trigger}>
      <DialogHeader>
        <DialogTitle className="font-system text-lg font-bold">{strings.privacy.title}</DialogTitle>
        <DialogDescription className="sr-only">{strings.privacy.intro}</DialogDescription>
      </DialogHeader>
      <div ref={scrollFog} className="scroll-fog -mx-4 overflow-y-auto px-4 pb-2 [--fog-size:40px]">
        <PrivacyContent headingLevel={3} />
      </div>
    </ContentDialog>
  )
}
