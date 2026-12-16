import { useNavigate } from '@tanstack/react-router'

import { startLogin } from '@/lib/login-tracking'
import { mockLogin } from '@/api/mock/handlers'
import type { LoginProvider } from '@/api/types'
import { appConfig } from '@/config/app'
import { strings } from '@/config/strings'
import { cn } from '@/lib/utils'

/**
 * 제공자 가이드라인에 맞춘 로그인 버튼. 로고는 공식 리소스에서 모양을 바꾸지 않고 잘라 쓴다 (frontend/public/login/)
 * - 카카오(design-guide): 바탕 #FEE500, 모서리 12px, 말풍선 심볼, 문구 검정 85%. 바탕만 좌우로 늘린다
 * - 네이버(BI 가이드): 바탕 #03A94D, N 로고 16px 이상, 문구는 로고보다 작게, 가운데 정렬 시 로고–문구 8px
 * - 구글(branding-guidelines): 흰 바탕, 1px #747775 테두리, 글자 #1F1F1F Google Sans Medium 14/20, G–문구 10px
 * 세 버튼은 같은 너비·높이로 두어 어느 하나가 덜 눈에 띄지 않게 한다
 */
const providerStyle: Record<
  LoginProvider,
  { button: string; logo: string; logoClass: string; gap: string }
> = {
  kakao: {
    button: 'rounded-xl bg-[#FEE500] text-black/85',
    logo: '/login/kakao-symbol.svg',
    logoClass: 'size-[18px]',
    gap: 'gap-2',
  },
  naver: {
    button: 'rounded-xl bg-[#03A94D] text-white',
    logo: '/login/naver-n.png',
    logoClass: 'size-4',
    gap: 'gap-2',
  },
  google: {
    button: 'rounded-xl border border-[#747775] bg-white text-[#1F1F1F]',
    // 공식 SVG는 흐림 필터로 그라데이션을 그려 iOS Safari에서 흐리게 보인다. 공식 @4x PNG에서 G만 잘라 쓴다
    logo: '/login/google-g.png',
    logoClass: 'size-5',
    gap: 'gap-2.5',
  },
}

/**
 * 소셜 로그인 버튼. OAuth는 브라우저 이동으로 시작한다 (api-spec §2).
 * 목 모드에서는 이동 대신 목 로그인 상태를 만들고 내 트리로 간다.
 * 이 브라우저에서 마지막으로 쓴 제공자면 "~로 계속하기", 아니면 "~로 시작하기"
 */
export function LoginButton({
  provider,
  isLastUsed = false,
}: {
  provider: LoginProvider
  isLastUsed?: boolean
}) {
  const navigate = useNavigate()
  const style = providerStyle[provider]
  const label = (isLastUsed ? strings.login.continueWith : strings.login.startWith)[provider]

  const handleClick = () => {
    startLogin(provider)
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
      className={cn(
        // 세 버튼 같은 글꼴: 라틴은 Google Sans(구글 가이드), 한글은 Google Sans에 없어 시스템 산세리프로 대체된다
        'flex h-12 w-full items-center justify-center px-3 font-login text-sm leading-5 font-medium transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:opacity-80',
        style.button,
        style.gap,
      )}
    >
      <img src={style.logo} alt="" className={cn('shrink-0', style.logoClass)} draggable={false} />
      <span>{label}</span>
    </button>
  )
}
