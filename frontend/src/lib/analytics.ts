import { utmOf } from '@/lib/share-mark'

/**
 * 이용 통계 (GTM → GA4, F-ANL). 이벤트는 모두 `track()`으로 `dataLayer`에 넣는다.
 *
 * 개인정보 경계 (POL-PRV-09): 닉네임, 편지 내용, 트리 ID, 사용자 ID는 보내지 않는다.
 * GA가 주소와 제목을 스스로 읽지 않도록 모든 이벤트에 가린 값을 함께 넣고, GTM에서 그 값을 쓰게 설정한다.
 * `VITE_GTM_ID`가 없으면 GTM을 불러오지 않는다 (로컬, 테스트, 설정 전 운영).
 */

/** 이벤트에 붙일 수 있는 값. 여기에 없는 값은 보낼 수 없다 */
export interface TrackParams {
  target_type?: 'friend' | 'pokemon' | 'unite'
  letter_kind?: 'friend' | 'public' | 'unite' | 'reply'
  pokemon_dex_no?: number
  pokemon_name?: string
  ball_id?: number
  provider?: string
  method?: 'copy_link' | 'web_share'
  pick?: string
  source?: 'popular' | 'search' | 'auto' | 'random' | 'choose'
  place?: 'landing' | 'pokemon_tree' | 'write' | 'sent' | 'prompt' | 'settings'
  page_number?: number
  error_code?: string
  button_id?: string
}

/** `dataLayer`는 앞 이벤트의 값을 기억한다. 이번에 없는 값은 비워서 섞이지 않게 한다 */
const PARAM_KEYS: ReadonlyArray<keyof TrackParams> = [
  'target_type',
  'letter_kind',
  'pokemon_dex_no',
  'pokemon_name',
  'ball_id',
  'provider',
  'method',
  'pick',
  'source',
  'place',
  'page_number',
  'error_code',
  'button_id',
]

/** 주소에 남겨도 되는 쿼리. 나머지(`nickname` 등)는 버린다 */
const KEPT_QUERY = /^(step|utm_[a-z]+)$/

/** 공유 링크로 도착한 첫 화면의 유입 값. 주소창에서는 지웠지만 그 화면의 이벤트에는 붙인다 */
let arrival: { pathname: string; utm: Record<string, string> } | null = null

/** `?s=`를 읽어 기억하고 주소창에서 지운다. 라우터를 만들기 전에 불러야 한다 */
function takeShareMark() {
  const url = new URL(window.location.href)
  const utm = utmOf(url.searchParams.get('s') ?? '')
  arrival = utm && { pathname: url.pathname, utm }
  if (!utm) return
  url.searchParams.delete('s')
  window.history.replaceState(window.history.state, '', url)
}

/** 지금 주소. 공유 링크로 도착한 화면에 있는 동안은 utm 값을 붙인다 */
function currentUrl(): string {
  const url = new URL(window.location.href)
  if (arrival?.pathname === url.pathname) {
    for (const [key, value] of Object.entries(arrival.utm)) url.searchParams.set(key, value)
  } else {
    arrival = null
  }
  return url.href
}

/** 트리 ID를 가린 주소. 쿼리는 유입 경로(utm)와 랜딩 단계만 남긴다 */
export function maskUrl(url: string): string {
  const { origin, pathname, searchParams } = new URL(url, window.location.origin)
  const path = pathname.replace(/^\/t\/[^/]+/, '/t/:id')
  const query = new URLSearchParams([...searchParams].filter(([key]) => KEPT_QUERY.test(key)))
  return `${origin}${path}${query.size > 0 ? `?${query}` : ''}`
}

/** 밖에서 들어온 주소는 어느 사이트인지만, 우리 주소는 가려서 남긴다 */
function maskReferrer(referrer: string): string {
  if (!referrer) return ''
  const { origin } = new URL(referrer)
  return origin === window.location.origin ? maskUrl(referrer) : origin
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>
  }
}

function push(entry: Record<string, unknown>) {
  window.dataLayer = window.dataLayer ?? []
  window.dataLayer.push(entry)
}

/**
 * `gtag('set', …)`과 같다. 모든 Google 태그에 적용된다. 태그는 `arguments` 객체로 들어온 것만 명령으로 읽는다.
 *
 * GA4 태그는 시작할 때 GTM 설정과 상관없이 `page_view`를 스스로 보낼 수 있다. 이 값이 없으면
 * 실제 주소(트리 ID 포함)를 읽으므로, GTM 변수와 별도로 여기에도 가린 값을 넣는다 (POL-PRV-09)
 */
function gtagSet(_command: 'set', _params: Record<string, unknown>) {
  window.dataLayer = window.dataLayer ?? []
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments as unknown as Record<string, unknown>)
}

/** 지금 화면과 그 앞 화면의 가린 주소. `trackPageView`가 갱신한다 */
let pageLocation = ''
let pageReferrer = ''

export function track(event: string, params: TrackParams = {}) {
  const location = maskUrl(currentUrl())
  push({
    ...Object.fromEntries(PARAM_KEYS.map((key) => [key, params[key]])),
    event,
    page_location: location,
    page_path: new URL(location).pathname,
    page_referrer: pageReferrer,
    page_title: 'PokéLetter',
  })
}

/** 화면이 바뀔 때마다 부른다. 같은 화면(버린 쿼리만 다른 경우)은 한 번만 센다 */
export function trackPageView() {
  const location = maskUrl(currentUrl())
  if (location === pageLocation) return
  pageReferrer = pageLocation || maskReferrer(document.referrer)
  pageLocation = location
  gtagSet('set', { page_location: pageLocation, page_referrer: pageReferrer })
  const dexNo = /\/pokemon\/(\d+)/.exec(location)?.[1]
  track('page_view', { pokemon_dex_no: dexNo ? Number(dexNo) : undefined })
}

/** 지금 주소로 그림 속 포켓몬을 누른 화면과, 포켓몬 화면이면 도감 번호를 알아낸다 */
export function walkerPlace(pathname: string): Pick<TrackParams, 'place' | 'pokemon_dex_no'> {
  const match = /^\/pokemon\/(\d+)(?:\/(write|sent))?/.exec(pathname)
  if (!match) return { place: 'landing' }
  return {
    place: (match[2] as 'write' | 'sent' | undefined) ?? 'pokemon_tree',
    pokemon_dex_no: Number(match[1]),
  }
}

/** `data-track="이름"`을 붙인 버튼·링크를 누르면 `button_click`을 보낸다 */
function trackMarkedClicks() {
  document.addEventListener(
    'click',
    (event) => {
      const marked = (event.target as Element).closest?.('[data-track]')
      if (marked) track('button_click', { button_id: marked.getAttribute('data-track') ?? '' })
    },
    // 눌러서 화면이 바뀌기 전에 지금 주소로 센다
    true,
  )
}

export function initAnalytics(gtmId: string | undefined = import.meta.env.VITE_GTM_ID) {
  takeShareMark()
  trackMarkedClicks()
  if (!gtmId) return
  // Google 태그는 GTM이 시작하는 순간의 값을 읽는다. 값이 없으면 GA가 실제 주소(트리 ID 포함)를 읽으므로 먼저 넣는다
  const page = {
    page_location: maskUrl(currentUrl()),
    page_referrer: maskReferrer(document.referrer),
    page_title: 'PokéLetter',
  }
  // 화면 보기는 앱의 `page_view` 이벤트로만 센다
  gtagSet('set', { ...page, send_page_view: false })
  push(page)
  push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`
  document.head.appendChild(script)
}
