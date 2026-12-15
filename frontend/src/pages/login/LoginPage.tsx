import { LoginPanel } from '@/components/login/LoginPanel'
import { PageLayout } from '@/components/layout/PageLayout'

/**
 * `/login` 소셜 로그인. 랜딩과 같은 게임 배경 장면(`scene`) 위에 로그인 카드를 올린다.
 * 장면 높이는 랜딩과 같고, 카드 내용이 길면 장면이 늘어난다
 */
export function LoginPage() {
  return <PageLayout scene={<LoginPanel />}>{null}</PageLayout>
}
