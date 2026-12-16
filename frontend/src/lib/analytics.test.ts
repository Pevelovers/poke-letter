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

    const sent = (window.dataLayer ?? []).filter((entry) => 'event' in entry)
    expect(sent[0]).toMatchObject({
      event: 'page_view',
      page_path: '/pokemon/25/sent',
      pokemon_dex_no: 25,
    })
    expect(sent[1]).toHaveProperty('pokemon_dex_no', undefined)
    expect(JSON.stringify(window.dataLayer)).not.toContain('지우')
  })

  it('GTM이 시작하기 전에 가린 주소를 넣는다', () => {
    window.history.replaceState(null, '', '/t/SECRET')
    initAnalytics('GTM-TEST')

    const events = window.dataLayer ?? []
    const masked = `${window.location.origin}/t/:id`
    // 모든 Google 태그에 적용하는 gtag('set') 명령과 GTM 변수가 gtm.js보다 앞선다
    expect(Array.from(events[0] as unknown as ArrayLike<unknown>)).toMatchObject([
      'set',
      { page_location: masked, send_page_view: false },
    ])
    expect(events[1]).toMatchObject({ page_location: masked })
    expect(events[2]).toMatchObject({ event: 'gtm.js' })
    // 객체가 아니라 arguments라서 JSON으로 바꿔도 값이 남는다
    expect(JSON.stringify(events)).not.toContain('SECRET')
    document.head.querySelector('script[src*="googletagmanager"]')?.remove()
  })

  it('공유 표시 ?s=는 주소창에서 지우고, 도착한 화면의 이벤트에 utm으로 남긴다', () => {
    window.history.replaceState(null, '', '/unite-tree?s=cu')
    initAnalytics(undefined)

    expect(window.location.search).toBe('')
    trackPageView()
    expect(window.dataLayer?.at(-1)).toMatchObject({
      page_location: `${window.location.origin}/unite-tree?utm_source=share&utm_medium=copy_link&utm_campaign=unite`,
    })

    window.history.replaceState(null, '', '/unite-tree/write')
    trackPageView()
    expect(window.dataLayer?.at(-1)).toMatchObject({
      page_location: `${window.location.origin}/unite-tree/write`,
    })
  })
})
