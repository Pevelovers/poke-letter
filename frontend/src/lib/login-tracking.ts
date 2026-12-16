import { track } from '@/lib/analytics'

/**
 * 소셜 로그인은 화면을 벗어났다 돌아온다. 누를 때 제공자를 적어 두고, 돌아와 로그인돼 있으면 성공으로 센다.
 * 탭을 닫으면 지워진다
 */
const KEY = 'pokeletter:login-pending'

export function startLogin(provider: string) {
  sessionStorage.setItem(KEY, provider)
  track('login_start', { provider })
}

export function pendingLogin(): string | null {
  return sessionStorage.getItem(KEY)
}

export function finishLogin(succeeded: boolean) {
  const provider = pendingLogin()
  sessionStorage.removeItem(KEY)
  if (provider && succeeded) track('login_success', { provider })
}
