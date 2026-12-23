type DeviceNavigator = Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & {
  /** Chromium 계열만 있다 (User-Agent Client Hints) */
  userAgentData?: { mobile: boolean }
}

/**
 * 휴대폰·태블릿인지. 편지 이미지 저장 버튼이 기기 공유창(모바일)을 열지, 파일을 내려받을지(PC) 정한다 (#151).
 * PC 브라우저도 파일 공유를 지원하는 경우가 있어(Windows Chrome, macOS Safari) 지원 여부만으로는 나누지 않는다
 */
export function isMobileDevice(nav: DeviceNavigator = navigator): boolean {
  if (nav.userAgentData?.mobile) return true
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent)) return true
  // iPadOS Safari는 기본으로 맥처럼 보인다. 터치 지점이 여러 개면 태블릿이다
  return /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1
}
