import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { strings } from '@/config/strings'
import { renderRoute } from '@/test/render'

const headline = () => screen.getByRole('heading', { level: 1 })
/** 줄바꿈이 있는 원문. 글자가 나오는 칸(typed-text)은 원문 그대로 비교한다 */
const FRIEND_GUIDE = strings.landing.friendGuide
/** 제목 전체 글자는 줄바꿈이 공백으로 합쳐져 읽히므로 공백으로 맞춘다 */
const FRIEND_GUIDE_TEXT = FRIEND_GUIDE.replace(/\s+/g, ' ')

/** 글자마다 다음 타이머가 다시 그린 뒤에 걸리므로, 40ms씩 나눠서 시간을 보낸다 */
function pass(ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 40) act(() => vi.advanceTimersByTime(40))
}

/** 유나이트 접수가 이미 끝난 설정으로 응답한다 */
function mockUniteClosed() {
  const original = client.apiRequest
  vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
    const response = (await original(path, options)) as Record<string, unknown>
    return path === '/config'
      ? ({ ...response, uniteCloseAt: '2020-01-01T00:00:00+09:00' } as never)
      : response
  })
}

describe('랜딩 단계', () => {
  afterEach(() => vi.restoreAllMocks())

  it('편지 보내기를 누르면 "누구에게 보낼까?"와 친구·포켓몬·유나이트·뒤로 버튼이 나온다', async () => {
    const { router } = renderRoute('/')

    await userEvent.click(await screen.findByRole('link', { name: '편지 보내기' }))

    await waitFor(() => expect(headline()).toHaveTextContent('누구에게 보낼까?'))
    expect(router.state.location.search).toEqual({ step: 'send' })
    // 버튼 순서: 포켓몬, 친구, 유나이트, 뒤로
    const names = Array.from(document.querySelectorAll('main a, main button'), (element) =>
      (element.getAttribute('aria-label') ?? element.textContent)?.trim(),
    )
    expect(names).toEqual(['포켓몬', '친구', '포켓몬 유나이트', '뒤로'])
    // 받는 사람 세 버튼은 한 줄에 나란히 놓이고 "뒤로"는 그 아래 한 줄이다 (#232)
    const row = screen.getByRole('button', { name: '친구' }).parentElement!
    // 세 칸은 너비가 같다. 글자가 긴 유나이트만 글자를 12px로 줄인다
    expect(row).toHaveClass('grid', 'grid-cols-3')
    expect(screen.getByRole('link', { name: '포켓몬 유나이트' })).toHaveClass('text-xs')
    expect(screen.getByRole('link', { name: '포켓몬' })).not.toHaveClass('text-xs')
    // 폭이 아주 좁으면 유나이트 칸만 넓힌다 (포켓몬·친구는 서로 같은 비율)
    expect(row).toHaveClass('max-[359px]:grid-cols-[1fr_1fr_1.3fr]')
    expect(row).toContainElement(screen.getByRole('link', { name: '포켓몬' }))
    expect(row).toContainElement(screen.getByRole('link', { name: '포켓몬 유나이트' }))
    expect(row).not.toContainElement(screen.getByRole('button', { name: '뒤로' }))
    // 처음 화면의 버튼은 사라진다
    expect(screen.queryByRole('link', { name: '편지 받기' })).not.toBeInTheDocument()
  })

  it('주소로 바로 들어와도 같은 단계를 보여 준다 (새로고침)', async () => {
    renderRoute('/?step=send')

    expect(await screen.findByRole('button', { name: '친구' })).toBeInTheDocument()
    expect(headline()).toHaveTextContent('누구에게 보낼까?')
  })

  it('알 수 없는 단계 값은 처음 화면으로 본다', async () => {
    renderRoute('/?step=friend')

    expect(await screen.findByRole('link', { name: '편지 보내기' })).toBeInTheDocument()
  })

  it('친구를 누르면 버튼은 그대로 두고 문구만 안내로 바뀐다 (단계가 따로 생기지 않는다)', async () => {
    const { router } = renderRoute('/?step=send')

    await userEvent.click(await screen.findByRole('button', { name: '친구' }))

    await waitFor(() => expect(headline()).toHaveTextContent(FRIEND_GUIDE_TEXT))
    expect(router.state.location.pathname).toBe('/')
    expect(router.state.location.search).toEqual({ step: 'send' })
    expect(screen.getByRole('button', { name: '친구' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '포켓몬' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '포켓몬 유나이트' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '뒤로' })).toBeInTheDocument()
  })

  describe('친구 안내 시간', () => {
    afterEach(() => vi.useRealTimers())

    it('글자가 다 나온 뒤 5초 동안 보여 주고, 그 뒤 "누구에게 보낼까?"로 돌아가 다시 쓴다', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      renderRoute('/?step=send')
      fireEvent.click(await screen.findByRole('button', { name: '친구' }))
      expect(screen.getByTestId('typed-text').textContent).toBe('')

      // 안내 문구가 한 글자씩 나온다
      pass(40 * 3)
      expect(screen.getByTestId('typed-text').textContent).toBe('친구가')

      // 다 나온 시점부터 5초를 센다. 글자가 나오는 시간은 포함하지 않는다
      pass(40 * FRIEND_GUIDE.length)
      expect(screen.getByTestId('typed-text').textContent).toBe(FRIEND_GUIDE)
      pass(4800)
      expect(headline()).toHaveTextContent(FRIEND_GUIDE_TEXT)

      pass(200)
      expect(headline()).toHaveTextContent('누구에게 보낼까?')
      expect(headline()).not.toHaveTextContent(FRIEND_GUIDE_TEXT)
      // 돌아온 질문도 처음부터 다시 한 글자씩 나온다
      // (가짜 시계가 실제 시간과 조금 어긋나므로 정확히 빈 문자열은 기대하지 않는다)
      expect(screen.getByTestId('typed-text').textContent!.length).toBeLessThan(6)
    })

    it('안내를 보는 중에 친구를 다시 눌러도 시간이 늘어나거나 다시 쓰지 않는다', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      renderRoute('/?step=send')
      fireEvent.click(await screen.findByRole('button', { name: '친구' }))
      pass(40 * (FRIEND_GUIDE.length + 2))
      expect(screen.getByTestId('typed-text').textContent).toBe(FRIEND_GUIDE)

      pass(3000)
      fireEvent.click(screen.getByRole('button', { name: '친구' }))
      expect(screen.getByTestId('typed-text').textContent).toBe(FRIEND_GUIDE)

      pass(2200)
      expect(headline()).toHaveTextContent('누구에게 보낼까?')
    })

    it('안내 중에 뒤로 갔다 다시 와도 안내가 남아 있지 않다', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      const { router } = renderRoute('/')
      fireEvent.click(await screen.findByRole('link', { name: '편지 보내기' }))
      fireEvent.click(await screen.findByRole('button', { name: '친구' }))
      expect(headline()).toHaveTextContent(FRIEND_GUIDE_TEXT)

      fireEvent.click(screen.getByRole('button', { name: '뒤로' }))
      await waitFor(() => expect(router.state.location.search).toEqual({}))
      fireEvent.click(await screen.findByRole('link', { name: '편지 보내기' }))

      await waitFor(() => expect(headline()).toHaveTextContent('누구에게 보낼까?'))
      expect(headline()).not.toHaveTextContent(FRIEND_GUIDE_TEXT)
    })
  })

  it('폰 뒤로가기처럼 한 단계씩 돌아간다 (누구에게 → 처음)', async () => {
    const { router } = renderRoute('/')
    await userEvent.click(await screen.findByRole('link', { name: '편지 보내기' }))
    await waitFor(() => expect(router.state.location.search).toEqual({ step: 'send' }))

    await userEvent.click(await screen.findByRole('button', { name: '뒤로' }))

    await waitFor(() => expect(router.state.location.search).toEqual({}))
    expect(await screen.findByRole('link', { name: '편지 보내기' })).toBeInTheDocument()
  })

  it('주소로 바로 들어와 돌아갈 곳이 없어도 뒤로가 앞 단계로 간다', async () => {
    mockUniteClosed()
    const { router } = renderRoute('/?step=unite')
    await screen.findByRole('link', { name: '유나이트 트리 보기' })

    await userEvent.click(screen.getByRole('button', { name: '뒤로' }))

    await waitFor(() => expect(router.state.location.search).toEqual({ step: 'send' }))
    expect(await screen.findByRole('link', { name: '포켓몬' })).toBeInTheDocument()
  })

  it('포켓몬은 포켓몬 트리 찾기로 이동한다', async () => {
    const { router } = renderRoute('/?step=send')

    await userEvent.click(await screen.findByRole('link', { name: '포켓몬' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/pokemon'))
  })

  it('유나이트는 접수 중이면 유나이트 트리로 이동한다', async () => {
    const { router } = renderRoute('/?step=send')

    await userEvent.click(await screen.findByRole('link', { name: '포켓몬 유나이트' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/unite-tree'))
  })

  it('접수가 끝났으면 유나이트가 안내 단계로 가고, 트리 보기 버튼이 나온다', async () => {
    mockUniteClosed()
    const { router } = renderRoute('/?step=send')

    // 설정을 받아 오기 전에는 유나이트 트리 링크라서, 안내 단계 링크로 바뀔 때까지 기다린다
    const unite = await screen.findByRole('link', { name: '포켓몬 유나이트' })
    await waitFor(() => expect(unite).toHaveAttribute('href', '/?step=unite'))
    await userEvent.click(unite)

    await waitFor(() =>
      expect(headline()).toHaveTextContent(
        '유나이트 편지 접수는 끝났어. 그래도 트리는 계속 볼 수 있어!',
      ),
    )
    expect(router.state.location.search).toEqual({ step: 'unite' })
    expect(screen.getByRole('link', { name: '유나이트 트리 보기' })).toHaveAttribute(
      'href',
      '/unite-tree',
    )
    expect(screen.getByRole('button', { name: '뒤로' })).toBeInTheDocument()
  })

  it('접수 중에는 유나이트 안내 단계를 쓰지 않고 누구에게 보낼까로 본다', async () => {
    renderRoute('/?step=unite')

    expect(await screen.findByRole('button', { name: '친구' })).toBeInTheDocument()
    expect(headline()).toHaveTextContent('누구에게 보낼까?')
  })

  it('딜리버드 눈 문구가 끝나면 지금 단계의 문구로 돌아간다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    renderRoute('/?step=send')
    const delibird = await screen.findByRole('button', { name: '딜리버드를 눌러 눈 내리게 하기' })

    fireEvent.click(delibird)
    act(() => vi.advanceTimersByTime(2000))
    expect(headline()).toHaveTextContent('눈이 내리기 시작했다!')
    act(() => vi.advanceTimersByTime(5000))
    expect(headline()).toHaveTextContent('누구에게 보낼까?')
    vi.useRealTimers()
  })
})
