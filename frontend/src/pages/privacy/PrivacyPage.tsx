import { PageLayout } from '@/components/layout/PageLayout'
import { PrivacyContent } from '@/components/privacy/PrivacyContent'
import { strings } from '@/config/strings'

/** `/privacy` 개인정보 처리방침 (SCR-08, F-OPS-02). 누구나 볼 수 있다 */
export function PrivacyPage() {
  return (
    <PageLayout className="gap-4">
      <h1 className="font-system text-2xl font-bold">{strings.privacy.title}</h1>
      <PrivacyContent />
    </PageLayout>
  )
}
