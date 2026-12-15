import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { configQuery } from '@/api/queries'
import type { LoginProvider } from '@/api/types'
import { LoginButton } from '@/components/auth/LoginButton'
import { strings } from '@/config/strings'
import { getLastLoginProvider } from '@/lib/last-login-provider'

/** 버튼 순서. 주 사용자가 카카오톡을 쓰므로 카카오를 맨 위에 둔다 */
const PROVIDER_ORDER: LoginProvider[] = ['kakao', 'naver', 'google']

/**
 * 로그인 UI (제목, 설명, 소셜 로그인 버튼, 처리방침 링크). 설정에서 켜진 제공자만 보여 준다 (POL-ACC-02).
 * 게임 배경 위에 올려도 글자가 잘 보이도록 #F8F8F8 둥근 카드에 담는다.
 * 모서리 반지름 = 안쪽 로그인 버튼의 반지름(rounded-xl) + 카드 패딩(p-4 = 1rem). 안쪽 버튼과 같은 중심의 둥근 모양이 된다.
 * `relative z-10`으로 배경 위에 올린다
 */
export function LoginPanel() {
  const { data: config } = useQuery(configQuery)
  const lastUsed = getLastLoginProvider()
  // 마지막으로 쓴 제공자를 맨 위로 올린다
  const providers = PROVIDER_ORDER.filter((provider) =>
    config?.loginProviders.includes(provider),
  ).sort((a, b) => Number(b === lastUsed) - Number(a === lastUsed))

  return (
    <section className="relative z-10 flex flex-col gap-6 rounded-[calc(var(--radius-xl)+1rem)] bg-[#F8F8F8] p-4 text-[#484848]">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl">{strings.login.title}</h1>
        <p className="whitespace-pre-line text-[#6b6b6b]">{strings.login.description}</p>
      </div>
      <div className="flex flex-col gap-3">
        {providers.map((provider) => (
          <div key={provider} className="flex flex-col gap-1">
            <LoginButton provider={provider} isLastUsed={provider === lastUsed} />
            {provider === lastUsed && (
              <p className="text-center font-sans text-xs text-[#6b6b6b]">
                {strings.login.recentlyUsed}
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="text-center font-sans text-xs text-[#6b6b6b]">
        <Link to="/privacy" className="underline" target="_blank" rel="noopener noreferrer">
          {strings.login.privacyNotice}
        </Link>
      </p>
    </section>
  )
}
