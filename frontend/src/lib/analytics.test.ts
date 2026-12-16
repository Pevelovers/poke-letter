import { initAnalytics, maskUrl, track, trackPageView } from './analytics'

describe('이용 통계의 개인정보 경계 (POL-PRV-09)', () => {
  beforeEach(() => {
    window.dataLayer = []
  })
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('트리 ID와 닉네임 같은 쿼리를 지우고 유입 경로만 남긴다', () => {
    const origin = window.location.origin
    expect(maskUrl('/t/AbC123/write')).toBe(`${origin}/t/:id/write`)
    expect(maskUrl('/pokemon/25/sent?nickname=지우&reserved=true')).toBe(
      `${origin}/pokemon/25/sent`,
    )
    expect(maskUrl('/?step=send&utm_source=kakao&x=1')).toBe(
      `${origin}/?step=send&utm_source=kakao`,
    )
  })

  it('화면 이벤트에 가린 주소를 넣고, 앞 이벤트의 값은 비운다', () => {
    window.history.replaceState(null, '', '/pokemon/25/sent?nickname=지우')
    trackPageView()
    track('logout')

    expect(window.dataLayer?.[0]).toMatchObject({
      event: 'page_view',
      page_path: '/pokemon/25/sent',
      pokemon_dex_no: 25,
    })
    expect(window.dataLayer?.[1]).toHaveProperty('pokemon_dex_no', undefined)
    expect(JSON.stringify(window.dataLayer)).not.toContain('지우')
  })

  it('GTM이 시작하기 전에 가린 주소를 넣는다', () => {
    window.history.replaceState(null, '', '/t/SECRET')
    initAnalytics('GTM-TEST')

    const events = window.dataLayer ?? []
    expect(events[0]).toMatchObject({ page_location: `${window.location.origin}/t/:id` })
    expect(events[1]).toMatchObject({ event: 'gtm.js' })
    expect(JSON.stringify(events)).not.toContain('SECRET')
    document.head.querySelector('script[src*="googletagmanager"]')?.remove()
  })
})
