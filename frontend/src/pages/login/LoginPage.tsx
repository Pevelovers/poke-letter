import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { LoginPanel } from '@/components/login/LoginPanel'
import { strings } from '@/config/strings'

/**
 * `/login` 소셜 로그인. 랜딩과 같은 게임 배경 장면(`scene`) 하단에 대화상자("로그인 방식을 선택해주세요")를 두고,
 * 로그인 버튼은 장면 아래 배경 밖에 놓는다. 장면 높이는 랜딩과 같다
 */
export function LoginPage() {
  return (
    <PageLayout scene={<TypingDialog text={strings.login.prompt} />}>
      <LoginPanel />
    </PageLayout>
  )
}
