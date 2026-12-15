import { FontCredits } from '@/components/common/FontCredits'
import { PageLayout } from '@/components/layout/PageLayout'
import { PrivacyContent } from '@/components/privacy/PrivacyContent'
import { strings } from '@/config/strings'

/**
 * `/privacy` 개인정보 처리방침 (SCR-08, F-OPS-02). 누구나 볼 수 있다.
 * 글을 읽는 화면이라 게임 배경은 깔지 않고, 글꼴 출처는 맨 아래에 표기한다 (#207)
 */
export function PrivacyPage() {
  return (
    <PageLayout className="gap-4" plainBackground>
      <h1 className="font-system text-2xl font-bold">{strings.privacy.title}</h1>
      <PrivacyContent />
      <FontCredits className="mt-2 border-t border-border pt-4 font-system text-xs leading-relaxed text-muted-foreground" />
    </PageLayout>
  )
}
