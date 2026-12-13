const KEY = 'pokeletter:returnTo'

/**
 * 로그인(처음이면 닉네임 정하기)을 마친 뒤 돌아올 화면 (US-14). 소셜 로그인은 끝나면 항상 `/me`로 오므로,
 * 떠나기 전에 이 탭의 sessionStorage에 적어 두고 `/me`가 읽어 보낸다. 탭을 닫으면 지워지고 서버로 보내지 않는다.
 * 다른 사이트로 보내지 않도록 이 서비스 안의 경로(`/`로 시작, `//` 제외)만 받는다
 */
export function setReturnTo(path: string) {
  if (!isInternalPath(path)) return
  try {
    sessionStorage.setItem(KEY, path)
  } catch {
    // 저장소를 못 쓰면 로그인 뒤 내 트리에 머문다
  }
}

/** 적어 둔 경로를 꺼내고 지운다 */
export function takeReturnTo(): string | null {
  try {
    const path = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return path && isInternalPath(path) ? path : null
  } catch {
    return null
  }
}

function isInternalPath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//')
}
