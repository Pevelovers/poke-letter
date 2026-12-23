import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { strings } from '@/config/strings'
import { useDevClock } from '@/lib/dev-clock'
import { clearSceneZoomed, markSceneZoomed, wasSceneZoomed } from '@/lib/scene-zoom-memory'
import { renderRoute } from '@/test/render'

describe('LandingPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('서비스 소개, 공개일, 비공식 고지를 보여 준다', async () => {
    renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByText(/12월 25일에 열려요/)).not.toBeInTheDocument()
    // 헤더: 메인 타이틀(서비스 이름)과 가운데 서브 타이틀. D-day 글자는 두지 않는다(남은 시간은 버튼 위 카운트다운)
    expect(screen.getByText(/키우미집에서 맞이하는 크리스마스/)).toBeInTheDocument()
    expect(screen.queryByText(/^D-(\d+|DAY)$/)).not.toBeInTheDocument()
    expect(screen.getByText('비공식 팬 프로젝트')).toBeInTheDocument()
    expect(screen.getByText(/pokeletter\.contact@gmail\.com/)).toBeInTheDocument()
  })

  it('1/31 이후 새 계정으로 로그인하다 돌아오면 가입 마감을 안내하고 주소의 표시를 지운다 (F-ACC-08)', async () => {
    const { router } = renderRoute('/?loginError=signup-closed')

    await waitFor(() =>
      expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
        '새 계정은 만들 수 없는 듯하다...',
      ),
    )
    await waitFor(() => expect(router.state.location.search).toEqual({}))
    // 다른 단계로 가면 안내는 사라진다
    await userEvent.click(screen.getByRole('link', { name: '편지 보내기' }))
    expect(screen.getByTestId('typed-text').parentElement).not.toHaveTextContent(
      '새 계정은 만들 수 없는 듯하다...',
    )
  })

  it('처음 화면에는 편지 보내기·편지 받기 두 버튼이 있다', async () => {
    renderRoute('/')

    expect(await screen.findByRole('link', { name: '편지 보내기' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '편지 받기' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '뒤로' })).not.toBeInTheDocument()
    // 두 버튼은 가로로 나란히 놓인다
    const buttons = screen.getByRole('link', { name: '편지 보내기' }).parentElement!
    expect(buttons).toHaveClass('grid-cols-2')
    expect(buttons).toContainElement(screen.getByRole('link', { name: '편지 받기' }))
    // 유나이트 배너는 없고 유나이트는 편지 보내기 2단계에서 고른다
    expect(screen.queryByRole('link', { name: /유나이트 작별 트리/ })).not.toBeInTheDocument()
  })

  it('로그인하지 않고 편지 받기를 누르면 로그인 화면에 도착한다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/me'
        ? Promise.reject(new ApiError(401, { code: 'UNAUTHORIZED', message: '로그인 필요' }))
        : original(path, options),
    )
    const { router } = renderRoute('/')

    await userEvent.click(await screen.findByRole('link', { name: '편지 받기' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('로그아웃한 뒤 편지 받기를 누르면 로그인 화면으로 간다 (닉네임 설정 화면이 아니라)', async () => {
    const { router } = renderRoute('/me')
    await userEvent.click(await screen.findByRole('button', { name: '로그아웃' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))

    await userEvent.click(await screen.findByRole('link', { name: '편지 받기' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('로그인했으면 편지 받기로 내 트리에 간다', async () => {
    const { router } = renderRoute('/')

    await userEvent.click(await screen.findByRole('link', { name: '편지 받기' }))

    expect(router.state.location.pathname).toBe('/me')
  })

  it('지금 인기 있는 포켓몬 트리를 장식과 함께 보여 주고, 그 포켓몬이 트리 바닥을 걷는다 (이동 버튼 없음)', async () => {
    renderRoute('/')

    // 목 데이터는 피카츄 편지가 가장 많다
    const walker = await screen.findByRole('img', { name: '피카츄' })
    // 제목·편지 수 문구는 없앴다
    expect(screen.queryByText('지금 인기 있는 포켓몬 트리')).not.toBeInTheDocument()
    expect(screen.queryByText(/편지 \d+통/)).not.toBeInTheDocument()
    expect(walker.closest('.pokemon-walker')).not.toBeNull()
    expect((await screen.findAllByRole('img', { name: '다이브볼' })).length).toBeGreaterThan(0)
    // 인기 트리로 가는 버튼은 없다 (그림 속 걷는 포켓몬으로만 보인다)
    expect(screen.queryByRole('link', { name: /트리 보러 가기/ })).not.toBeInTheDocument()
  })

  it('포켓몬 트리가 하나도 없으면 빈 트리만 보여 주고 안내 문구는 없다', async () => {
    const original = client.apiRequest
    const spy = vi
      .spyOn(client, 'apiRequest')
      .mockImplementation((path, options) =>
        path === '/landing' ? Promise.resolve({ popular: null } as never) : original(path, options),
      )
    renderRoute('/')

    await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(spy.mock.calls.map(([path]) => path)).toContain('/landing'))
    // 응답이 화면에 반영될 시간을 준 뒤에도 문구가 없다
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByText(/아직 포켓몬 트리가 없어요/)).not.toBeInTheDocument()
    expect(screen.queryByText(/첫 편지를 보내/)).not.toBeInTheDocument()
    expect(document.querySelector('.pokemon-walker')).toBeNull()
  })

  it('예전 소개 문구는 보이지 않는다', async () => {
    renderRoute('/')
    await screen.findByRole('heading', { level: 1 })
    expect(
      screen.queryByText(/친구들이 포켓몬과 메시지를 담은 볼을 달아 줘요/),
    ).not.toBeInTheDocument()
  })

  // 목 공용 편지는 12/15 09시부터 한 시간 간격의 고정 시각이다. 목 `/landing`은 "방금 끝난 3시간 구간"의 편지 수를 쓰므로
  // 실행 시각에 따라 결과가 달라진다. 시각(Date만)을 고정해 어느 때 돌려도 같은 결과가 나오게 한다 (#208)
  const atKst = (time: string) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(`2026-12-15T${time}:00+09:00`))
  }

  it('인기 트리에는 가장 최근 편지 묶음(오래된 순 마지막 쪽)만 단다', async () => {
    // 08시: 방금 끝난 구간(03~06시)에 편지가 없어 누적 1등 → 피카츄 10통이라 10개가 꽉 차게 달린다
    atKst('08:00')
    renderRoute('/')

    await screen.findByRole('img', { name: '피카츄' })
    await waitFor(() => expect(screen.getAllByRole('img', { name: /볼$/ }).length).toBe(10))
  })

  it('방금 끝난 3시간 구간에 편지가 있으면 그 구간의 편지 수로 묶음을 정한다', async () => {
    // 19시: 방금 끝난 구간(15~18시)의 피카츄 편지는 3통(15~17시) → 3통이라 3개가 달린다
    atKst('19:00')
    renderRoute('/')

    await screen.findByRole('img', { name: '피카츄' })
    await waitFor(() => expect(screen.getAllByRole('img', { name: /볼$/ }).length).toBe(3))
  })

  it('크리스마스부터 눈과 연속 점프가 바로 시작되고 누를 때마다 함께 멈추거나 재개된다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2026-12-25T00:00:00+09:00') })
    renderRoute('/')
    const bird = await screen.findByRole('button', { name: '딜리버드를 눌러 눈 그치게 하기' })
    expect(bird.querySelector('.delibird-hop')).toHaveClass('delibird-loop')
    expect(screen.getAllByTestId('snowflake').length).toBeGreaterThan(0)
    const flakes = screen.getAllByTestId('snowflake')
    expect(flakes.every((flake) => parseFloat(flake.style.animationDelay) >= 0)).toBe(true)
    fireEvent.click(bird)
    expect(flakes[0]).toBeInTheDocument()
    // jsdom에 AnimationEvent가 없으면 React는 WebKit 이벤트를 구독한다.
    const webkit = !('AnimationEvent' in window)
    fireEvent(
      flakes[0],
      new Event(webkit ? 'webkitAnimationIteration' : 'animationiteration', { bubbles: true }),
    )
    fireEvent(
      flakes[1],
      new Event(webkit ? 'webkitAnimationStart' : 'animationstart', { bubbles: true }),
    )
    expect(screen.getAllByTestId('snowflake')).toHaveLength(flakes.length - 2)
    expect(bird.querySelector('.delibird-hop')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('눈이 그쳤다!')
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('눈이 그쳤다!')
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryAllByTestId('snowflake')).toHaveLength(0)
    fireEvent.click(bird)
    expect(bird.querySelector('.delibird-hop')).toHaveClass('delibird-loop')
    act(() => vi.advanceTimersByTime(33000))
    expect(screen.getAllByTestId('snowflake').length).toBeGreaterThan(0)
  })

  it('딜리버드를 누르면 2초 뒤 눈이 내리고 문구가 5초 보이며, 눈은 30초 동안 내린다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    renderRoute('/')
    const delibird = await screen.findByRole('button', { name: '딜리버드를 눌러 눈 내리게 하기' })
    const headline = () => screen.getByRole('heading', { level: 1 })

    fireEvent.click(delibird)
    expect(headline()).not.toHaveTextContent('눈이 내리기 시작했다!')
    expect(screen.queryAllByTestId('snowflake')).toHaveLength(0)

    act(() => vi.advanceTimersByTime(2000))
    expect(headline()).toHaveTextContent('눈이 내리기 시작했다!')
    const flakes = screen.getAllByTestId('snowflake')
    expect(flakes.length).toBeGreaterThan(10)
    for (const flake of flakes) {
      expect(['0.4', '0.5', '0.6', '0.7', '0.8']).toContain(flake.style.opacity)
    }

    act(() => vi.advanceTimersByTime(5000))
    expect(headline()).not.toHaveTextContent('눈이 내리기 시작했다!')
    expect(screen.getAllByTestId('snowflake').length).toBeGreaterThan(10)

    // 그치기 1.5초 전부터 서서히 사라지고, 30초가 되면 없어진다
    act(() => vi.advanceTimersByTime(23_500))
    const overlay = screen.getAllByTestId('snowflake')[0].parentElement!
    expect(overlay).toHaveClass('opacity-0')
    act(() => vi.advanceTimersByTime(1500))
    expect(screen.queryAllByTestId('snowflake')).toHaveLength(0)
    vi.useRealTimers()
  })
})

describe('LandingPage 줌아웃 (#238)', () => {
  afterEach(() => clearSceneZoomed())

  it('트리 화면에서 돌아오면 확대된 배경에서 시작해 1배로 줄어든다', async () => {
    markSceneZoomed()
    renderRoute('/')

    const bg = await screen.findByTestId('scene-background')
    await waitFor(() => expect(bg.style.transform).toMatch(/scale\(1\)$/))
    // 한 번 보여 주면 기록이 지워져 다음 방문은 그대로다
    expect(wasSceneZoomed()).toBe(false)
  })

  it('처음 들어온 랜딩은 줌아웃 없이 그대로 보인다', async () => {
    renderRoute('/')

    const bg = await screen.findByTestId('scene-background')
    expect(bg.style.transform).toBe('')
    expect(bg).not.toHaveAttribute('data-zoom')
  })
})

describe('LandingPage 카운트다운 (#262)', () => {
  afterEach(() => useDevClock.getState().setOffset(0))

  it('버튼 위에 편지가 열리기까지 남은 시간을 DD:HH:MM:SS로 보여 준다', async () => {
    renderRoute('/')

    // 테스트 시계: 12/17 12:00 → 12/25 00:00까지 7일 12시간
    const timer = await screen.findByRole('timer', { name: '편지가 열리기까지 남은 시간' })
    expect(timer).toHaveTextContent('07:12:00:00')
    // 숫자 앞(위)에 "편지 오픈까지" 문구가 있고, 가운데 정렬이다
    const caption = screen.getByText('편지 오픈까지')
    expect(caption.compareDocumentPosition(timer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(timer.parentElement).toHaveClass('items-center', 'text-center')
    // 버튼들보다 위에 있다
    const send = await screen.findByRole('link', { name: '편지 보내기' })
    expect(timer.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('누구에게 보낼까? 단계(?step=send)에서는 보이지 않는다', async () => {
    renderRoute('/?step=send')

    await screen.findByRole('link', { name: '포켓몬' })
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(screen.queryByText('편지 오픈까지')).not.toBeInTheDocument()
  })

  it('대화상자를 유지하며 공개, 접수 마감, 서비스 종료 순으로 카운트다운을 전환한다', async () => {
    const at = (iso: string) =>
      act(() => useDevClock.getState().setOffset(Date.parse(iso) - Date.now()))
    at('2026-12-24T23:59:59+09:00')
    renderRoute('/')
    await screen.findByRole('timer')
    expect(screen.queryByText('편지가 열렸어요!')).not.toBeInTheDocument()
    expect(screen.queryAllByTestId('snowflake')).toHaveLength(0)
    at('2026-12-25T00:00:00+09:00')
    expect(screen.getAllByTestId('snowflake').length).toBeGreaterThan(0)
    const expectCountdown = (name: string, time: string) => {
      expect(screen.getByRole('timer', { name })).toHaveTextContent(time)
      expect(screen.getByText(name)).toBeInTheDocument()
      expect(screen.getByTestId('typed-text').parentElement?.textContent).toBe(
        '마음을 전하세요\n친구에게, 모험을 함께한 동료에게',
      )
    }
    expectCountdown('친구, 포켓몬 편지 접수 마감까지', '37:00:00:00')
    at('2027-01-30T23:59:59+09:00')
    expectCountdown('친구, 포켓몬 편지 접수 마감까지', '00:00:00:01')
    at('2027-01-31T00:00:00+09:00')
    expectCountdown('포켓몬 유나이트 편지 접수 마감까지', '51:09:00:00')
    at('2027-03-23T08:59:59+09:00')
    expectCountdown('포켓몬 유나이트 편지 접수 마감까지', '00:00:00:01')
    at('2027-03-23T09:00:00+09:00')
    expectCountdown('PokéLetter 서비스 종료까지', '08:15:00:00')
    expect(screen.getByRole('link', { name: '편지 보내기' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '편지 받기' })).toBeInTheDocument()
    at('2027-03-31T23:59:59+09:00')
    expectCountdown('PokéLetter 서비스 종료까지', '00:00:00:01')
    at('2027-04-01T00:00:00+09:00')
    expect(
      screen.getByRole('heading', { name: '포케레터 서비스가 종료됐어요.' }),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('typed-text')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: '딜리버드' })).toBeInTheDocument()
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  })

  it('공개 후에도 보내기 단계에는 마감 안내를 표시하지 않는다', async () => {
    useDevClock.getState().setOffset(8 * 86_400_000)
    renderRoute('/?step=send')
    await screen.findByRole('link', { name: '포켓몬' })
    expect(screen.queryByText('편지가 열렸어요!')).not.toBeInTheDocument()
    for (const date of ['2027-01-17', '2027-01-31', '2027-03-24']) {
      act(() => useDevClock.getState().setOffset(Date.parse(date + 'T00:00:00+09:00') - Date.now()))
      expect(screen.queryByRole('timer')).not.toBeInTheDocument()
      expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
        strings.landing.askRecipient,
      )
    }
  })
})
