import { isMobileDevice } from '@/lib/device'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const KAKAOTALK = `${ANDROID} KAKAOTALK 10.9.0`
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
const WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

describe('모바일 기기 구분', () => {
  it.each([
    ['iPhone', IPHONE, 5],
    ['Android', ANDROID, 5],
    ['카카오톡 인앱', KAKAOTALK, 5],
    ['iPadOS(맥처럼 보임)', MAC, 5],
  ])('%s는 모바일이다', (_, userAgent, maxTouchPoints) => {
    expect(isMobileDevice({ userAgent, maxTouchPoints })).toBe(true)
  })

  it.each([
    ['macOS Safari', MAC],
    ['Windows Chrome', WINDOWS],
  ])('%s는 PC다', (_, userAgent) => {
    expect(isMobileDevice({ userAgent, maxTouchPoints: 0 })).toBe(false)
  })

  it('Client Hints가 모바일이라고 하면 모바일이다', () => {
    expect(
      isMobileDevice({ userAgent: WINDOWS, maxTouchPoints: 0, userAgentData: { mobile: true } }),
    ).toBe(true)
  })
})
