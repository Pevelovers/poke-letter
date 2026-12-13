import type { LoginProvider } from '@/api/types'

const KEY = 'pokeletter:lastLoginProvider'
const PROVIDERS: readonly LoginProvider[] = ['kakao', 'naver', 'google']

/**
 * 이 브라우저에서 마지막으로 로그인에 성공한 제공자. 로그인 버튼 문구("~로 계속하기")와 순서에만 쓴다.
 * 서버로 보내지 않는 화면 전용 값이다. 로그아웃해도 남기고, 탈퇴하면 지운다
 */
export function getLastLoginProvider(): LoginProvider | null {
  try {
    const value = localStorage.getItem(KEY)
    return PROVIDERS.find((provider) => provider === value) ?? null
  } catch {
    return null
  }
}

export function setLastLoginProvider(provider: LoginProvider) {
  try {
    localStorage.setItem(KEY, provider)
  } catch {
    // 저장소를 못 쓰는 환경(사파리 개인 정보 보호 모드 등)에서는 기록하지 않는다
  }
}

export function clearLastLoginProvider() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // 위와 같음
  }
}
