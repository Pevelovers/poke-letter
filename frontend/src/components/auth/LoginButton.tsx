import { useNavigate } from '@tanstack/react-router'

import { mockLogin } from '@/api/mock/handlers'
import type { LoginProvider } from '@/api/types'
import { appConfig } from '@/config/app'
import { strings } from '@/config/strings'

/**
 * 제공자가 배포한 공식 버튼 이미지 (frontend/public/login/). 색·모양·로고·문구를 바꾸지 않고 비율만 유지해 줄인다
 * - 구글: 버튼 키트 Light / 텍스트 있음 / Square (branding-guidelines)
 * - 카카오: kakao_login_kr_medium (design-guide)
 * - 네이버: NAVER_login_Light_KR_green_narrow_H56 (BI 가이드)
 */
const providerImage: Record<LoginProvider, string> = {
  google: '/login/google.svg',
  kakao: '/login/kakao.svg',
  naver: '/login/naver.png',
}

/**
 * 소셜 로그인 버튼. OAuth는 브라우저 이동으로 시작한다 (api-spec §2).
 * 목 모드에서는 이동 대신 목 로그인 상태를 만들고 내 트리로 간다.
 * 세 버튼을 같은 높이로 두어 어느 하나가 덜 눈에 띄지 않게 한다 (구글 가이드).
 */
export function LoginButton({ provider }: { provider: LoginProvider }) {
  const navigate = useNavigate()

  const handleClick = () => {
    if (appConfig.useMockApi) {
      mockLogin(provider)
      void navigate({ to: '/me' })
      return
    }
    window.location.assign(`/oauth2/authorization/${provider}`)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={strings.login.providers[provider]}
      className="mx-auto block rounded-lg transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:opacity-80"
    >
      <img src={providerImage[provider]} alt="" className="block h-12 w-auto" draggable={false} />
    </button>
  )
}
