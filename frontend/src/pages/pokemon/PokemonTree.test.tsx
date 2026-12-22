import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { resetMockState } from '@/api/mock/db'
import { mockLogin } from '@/api/mock/handlers'
import { strings } from '@/config/strings'
import { renderRoute } from '@/test/render'

describe('포켓몬 트리 찾기', () => {
  afterEach(() => vi.restoreAllMocks())

  it('검색 전에는 인기 포켓몬만 보여 준다 (방금 끝난 구간에 편지가 없으면 누적 순, 1·2·3위)', async () => {
    renderRoute('/pokemon')

    const rows = await screen.findAllByRole('link', { name: /편지 \d+통/ })
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('피카츄'),
      expect.stringContaining('파이리'),
      expect.stringContaining('이브이'),
    ])
    expect(rows[0]).toHaveTextContent('편지 10통')
    expect(rows[0]).toHaveAttribute('href', '/pokemon/25')
  })

  it('방금 끝난 3시간 구간의 편지 수로 순위를 매기고, 편지 수는 누적으로 보여 준다 (#271)', async () => {
    // 12/15 12시: 방금 끝난 구간(09~12시)에 피카츄 3통, 파이리 3통, 이브이 1통 → 피카츄·파이리 공동 1위(누적이 많은 피카츄 먼저), 이브이 2위
    vi.setSystemTime(new Date('2026-12-15T12:00:00+09:00'))
    renderRoute('/pokemon')

    const rows = await screen.findAllByRole('link', { name: /편지 \d+통/ })
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/피카츄.*편지 10통/),
      expect.stringMatching(/파이리.*편지 6통/),
      expect.stringMatching(/이브이.*편지 1통/),
    ])
  })

  it('트리가 하나도 없으면 안내 문구도, 인기 트리 제목도 보이지 않는다', async () => {
    // 테스트 준비 코드가 채운 편지를 지워 앱 목(pnpm dev)과 같은 빈 상태로 만든다
    resetMockState()
    renderRoute('/pokemon')

    await screen.findByRole('searchbox')
    // 목록 응답이 반영될 때까지 기다린다 (불러오는 중 문구가 사라짐)
    await waitFor(() => expect(screen.queryByText('불러오는 중이에요')).not.toBeInTheDocument())
    expect(screen.queryByText(/아직 포켓몬 트리가 없어요/)).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '인기 트리' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /편지 \d+통/ })).not.toBeInTheDocument()
  })

  it('이름·초성·도감 번호로 찾고, 트리가 없는 포켓몬은 편지 수를 비워 둔다', async () => {
    renderRoute('/pokemon')
    const input = await screen.findByLabelText('포켓몬 이름, 도감 번호')

    await userEvent.type(input, 'ㅍㅋㅊ')
    expect(await screen.findByRole('link', { name: /피카츄.*편지 10통/ })).toBeInTheDocument()

    await userEvent.clear(input)
    await userEvent.type(input, '7')
    const squirtle = await screen.findByRole('link', { name: /꼬부기/ })
    expect(squirtle).not.toHaveTextContent(/편지|트리 없음/)

    await userEvent.clear(input)
    await userEvent.type(input, '지라치')
    expect(await screen.findByRole('link', { name: /지라치/ })).not.toHaveTextContent(
      /편지|트리 없음/,
    )

    await userEvent.clear(input)
    await userEvent.type(input, '없는포켓몬')
    expect(await screen.findByText('찾는 포켓몬이 없어요.')).toBeInTheDocument()
  })

  it('X 버튼으로 검색어를 지우고, 확인 버튼을 누르면 입력을 끝낸다(키패드를 내린다)', async () => {
    renderRoute('/pokemon')
    const input = await screen.findByLabelText('포켓몬 이름, 도감 번호')

    // 검색어가 없으면 X 버튼도 없다
    expect(screen.queryByRole('button', { name: '지우기' })).not.toBeInTheDocument()
    await userEvent.type(input, '피카')
    await userEvent.click(screen.getByRole('button', { name: '지우기' }))
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()

    await userEvent.type(input, '피카')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))
    expect(input).not.toHaveFocus()
    expect(input).toHaveValue('피카')
  })

  it('목록 아래 뒤로 버튼은 "누구에게 보낼까?"로 가고, 거기서 뒤로를 눌러도 되돌아오지 않는다', async () => {
    const { router } = renderRoute('/pokemon')
    const list = (await screen.findByRole('link', { name: /피카츄/ })).closest('ul')
    expect(list).not.toHaveClass('max-h-[40svh]')
    expect(list).not.toHaveClass('scroll-fog')
    expect(screen.getByRole('link', { name: '뒤로' })).toHaveAttribute('data-track', 'find_back')

    await userEvent.click(screen.getByRole('link', { name: '뒤로' }))
    await userEvent.click(await screen.findByRole('button', { name: '뒤로' }))

    await waitFor(() => expect(router.state.location.search).toEqual({}))
    expect(router.state.location.pathname).toBe('/')
  })

  it('긴 검색 결과만 펼치고 검색어를 바꾸면 다시 접는다', async () => {
    const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(500)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(240)
    renderRoute('/pokemon')
    await screen.findByRole('list', { name: strings.pokemonTree.popular })
    expect(screen.queryByText('전체 보기')).not.toBeInTheDocument()
    const input = screen.getByRole('searchbox')
    await userEvent.type(input, 'ㅍ')
    const expand = await screen.findByRole('button', { name: '전체 보기' })
    expect(expand).toHaveAttribute('data-track', 'find_show_all')
    expect(screen.getByRole('list', { name: strings.pokemonTree.searchLabel })).toHaveClass(
      'scroll-fog',
      'max-h-[40svh]',
    )
    await userEvent.click(expand)
    expect(screen.getByRole('list', { name: strings.pokemonTree.searchLabel })).toHaveFocus()
    expect(screen.getByRole('list', { name: strings.pokemonTree.searchLabel })).not.toHaveClass(
      'scroll-fog',
    )
    expect(screen.queryByText('전체 보기')).not.toBeInTheDocument()
    await userEvent.type(input, 'ㅋ')
    expect(await screen.findByText('전체 보기')).toBeInTheDocument()
    height.mockReturnValue(100)
    await userEvent.type(input, 'ㅊ')
    await waitFor(() => expect(screen.queryByText('전체 보기')).not.toBeInTheDocument())
  })

  it('확인을 누르면 검색 결과가 잘 보이게 검색 칸까지 내린다', async () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    renderRoute('/pokemon')
    const input = await screen.findByLabelText('포켓몬 이름, 도감 번호')

    await userEvent.type(input, '피카')
    await userEvent.click(screen.getByRole('button', { name: '확인' }))

    await waitFor(() =>
      expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' })),
    )
    expect(scrollIntoView.mock.contexts[0]).toContainElement(input)
  })
})

describe('포켓몬 트리 보기', () => {
  afterEach(() => vi.restoreAllMocks())

  it('최근 편지부터 10개를 달고, 공개 전에는 눌러도 내용을 보여 주지 않는다', async () => {
    renderRoute('/pokemon/25')

    // 제목은 화면 읽기용(sr-only)으로만 남기고 눈에 보이게 두지 않는다
    expect(await screen.findByRole('heading', { name: '피카츄 트리' })).toHaveClass('sr-only')
    // 포켓몬 그림·디데이·편지 수는 화면에 두지 않는다 (#260). 그 포켓몬이 트리 바닥을 걸어 다닌다
    expect(screen.queryByText('편지 10통')).not.toBeInTheDocument()
    expect(screen.queryByText(/12월 25일에 열려요/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /피카츄.*(점프|뛰)/ })).toBeInTheDocument()
    expect(screen.getByTestId('scene-background')).toBeInTheDocument()
    const ornaments = within(screen.getByRole('list', { name: '장식' })).getAllByRole('button')
    expect(ornaments).toHaveLength(10)

    await userEvent.click(ornaments[0])
    // 내용은 열 수 없고, 닉네임만 보고 신고할 수 있는 창이 열린다
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('편지는 12월 25일에 열 수 있어요.')).toBeInTheDocument()
    expect(within(dialog).queryByText('메리 크리스마스! 올해도 고마웠어.')).not.toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '신고하기' })).toBeInTheDocument()
  })

  it('로그인했으면 내 편지에 표시를 단다', async () => {
    mockLogin('kakao')
    renderRoute('/pokemon/25')

    expect(await screen.findByLabelText('빛나의 장식 (내 편지)')).toBeInTheDocument()
    expect(screen.getByText('★ 표시는 내가 보낸 편지예요.')).toBeInTheDocument()
  })

  it('공개된 공용 편지는 작성자에게만 이미지 저장을 제공한다', async () => {
    mockLogin('kakao')
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/pokemon/25')
    await userEvent.click(await screen.findByLabelText('빛나의 장식 (내 편지)'))
    expect(await screen.findByRole('button', { name: '이미지로 저장' })).toBeEnabled()
  })

  it.each([true, false])(
    '잠금 표시나 열기 거절이면 본문 없이 신고할 수 있다 (locked %s)',
    async (locked) => {
      localStorage.setItem('pokeletter:mock-revealed', 'true')
      mockLogin('naver')
      const original = client.apiRequest
      const spy = vi.spyOn(client, 'apiRequest').mockImplementation((path, options) => {
        if (!locked && path.includes('/letters/'))
          return Promise.reject(new ApiError(403, { code: 'LETTER_PRIVATE', message: 'private' }))
        return original(path, options)
      })
      renderRoute(locked ? '/pokemon/25' : '/pokemon/4')
      const button = locked
        ? await screen.findByLabelText('빛나의 장식')
        : (await screen.findAllByRole('button', { name: /의 장식/ }))[0]
      await userEvent.click(button)
      expect(await screen.findByText('쓴 사람만 볼 수 있는 편지예요.')).toBeInTheDocument()
      expect(screen.getByText('신고하기')).toBeInTheDocument()
      expect(screen.queryByText('메리 크리스마스! 올해도 고마웠어.')).not.toBeInTheDocument()
      expect(spy.mock.calls.some(([path]) => path.includes('/letters/'))).toBe(!locked)
    },
  )

  it('공개 후에는 장식을 눌러 편지를 연다', async () => {
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/pokemon/4')

    const ornaments = await screen.findAllByRole('button', { name: /의 장식/ })
    await userEvent.click(ornaments[0])

    const dialog = await screen.findByRole('dialog')
    const letter = await within(dialog).findByText('메리 크리스마스! 올해도 고마웠어.')
    expect(letter).toBeInTheDocument()
    expect(letter).toHaveClass('select-text')
    expect(within(dialog).queryByRole('button', { name: '이미지로 저장' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('heading', { name: /의 편지/ })).toBeInTheDocument()
  })

  it('헤더에 트리 이름을 보여 주고, 편지가 없어도 안내 문구는 두지 않는다', async () => {
    renderRoute('/pokemon/7')

    expect(await screen.findByRole('heading', { name: '꼬부기 트리' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toHaveTextContent('— 꼬부기의 트리')
    expect(screen.getByRole('link', { name: '뒤로' })).toHaveAttribute('href', '/pokemon')

    expect(screen.queryByText(/아직 꼬부기 트리가 없어요/)).not.toBeInTheDocument()
    expect(screen.queryByText(/첫 편지를 보내/)).not.toBeInTheDocument()
  })

  it('불러오는 문구 없이 장면을 먼저 보여 주고 줌인한다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path.startsWith('/pokemon-trees/') ? new Promise(() => {}) : original(path, options),
    )
    renderRoute('/pokemon/7')

    const bg = await screen.findByTestId('scene-background')
    await waitFor(() => expect(bg).toHaveAttribute('data-zoom'))
    expect(screen.getByTestId('tree-scene')).toBeInTheDocument()
    expect(screen.queryByText(strings.common.loading)).not.toBeInTheDocument()
    // 아직 이름을 모르므로 부제와 대사는 비어 있다
    expect(screen.getByRole('banner')).not.toHaveTextContent(strings.subtitle)
    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent('')
  })

  it('포켓몬을 누를 때마다 대사가 다른 것으로 바뀐다', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const lines = strings.pokemonTree.idleLines.map((line) => line('꼬부기'))
    renderRoute('/pokemon/7')
    const walker = await screen.findByRole('button', { name: '꼬부기 점프시키기' })
    const dialogText = () => screen.getByTestId('typed-text').parentElement
    expect(dialogText()).toHaveTextContent(lines[0])

    await userEvent.click(walker)
    expect(dialogText()).toHaveTextContent(lines[1])
    // 점프를 쉬는 동안에 바로 다시 눌러도 바뀐다
    await userEvent.click(walker)
    expect(dialogText()).toHaveTextContent(lines[0])
  })

  it('뒤로 버튼을 누르면 트리 찾기로 돌아가고, 배경이 줄어들며 들어온다', async () => {
    renderRoute('/pokemon/7')
    await screen.findByRole('heading', { name: '꼬부기 트리' })

    await userEvent.click(screen.getByRole('link', { name: '뒤로' }))

    await screen.findByRole('searchbox')
    const bg = screen.getByTestId('scene-background')
    // 줌아웃한 장면은 1배(scale(1))로 끝난다. 그냥 들어온 찾기 화면에는 transform이 없다
    await waitFor(() => expect(bg.style.transform).toMatch(/scale\(1\)$/))
  })

  it('장면 아래 대화상자의 대사는 무작위이고, 다시 들어오면 다른 대사가 나온다', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const lines = strings.pokemonTree.idleLines.map((line) => line('꼬부기'))

    const first = renderRoute('/pokemon/7')
    await screen.findByRole('heading', { name: '꼬부기 트리' })
    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(lines[0])
    first.unmount()

    renderRoute('/pokemon/7')
    await screen.findByRole('heading', { name: '꼬부기 트리' })
    // 글자가 한 글자씩 나오므로 나온 글자와 아직 안 나온 글자를 합쳐 비교한다
    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(lines[1])
  })

  it('없는 도감 번호면 찾을 수 없다고 안내한다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path.startsWith('/pokemon-trees/')
        ? Promise.reject(new ApiError(404, { code: 'POKEMON_NOT_FOUND', message: '없음' }))
        : original(path, options),
    )
    renderRoute('/pokemon/99999')

    expect(await screen.findByText('포켓몬을 찾을 수 없어요')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('link', { name: '포켓몬 트리 찾기' })).toHaveAttribute(
        'href',
        '/pokemon',
      ),
    )
  })
})
