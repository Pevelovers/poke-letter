import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import { mockLogin } from '@/api/mock/handlers'
import type { UniteTreeResponse, WriteUniteLetterRequest } from '@/api/types'
import { markUniteSent } from '@/lib/unite-cooldown'
import { useUniteDraftStore } from '@/stores/uniteDraft'
import { renderRoute } from '@/test/render'

describe('유나이트 작별 트리 보기', () => {
  afterEach(() => vi.restoreAllMocks())

  it('우표를 최근 편지부터 10개씩 트리에 달아 보여 주고, 쪽을 넘길 수 있다', async () => {
    renderRoute('/unite-tree')

    expect(
      await screen.findByRole('heading', { name: '포켓몬 유나이트 작별 트리' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('작별 편지 45통')).toBeInTheDocument()
    const stamps = await screen.findAllByRole('button', { name: /의 우표/ })
    expect(stamps).toHaveLength(10)
    expect(within(screen.getByTestId('tree-scene')).getAllByRole('button')).toHaveLength(10)
    expect(screen.queryByText(/12월 25일에 열려요/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '다음 장식' }))
    await waitFor(() => expect(screen.getAllByRole('button', { name: /의 우표/ })).toHaveLength(10))
    expect(screen.getByRole('link', { name: '작별 편지 남기기' })).toHaveAttribute(
      'href',
      '/unite-tree/write',
    )
  })

  it('다음 쪽을 미리 받아, 넘기면 다시 요청하지 않는다', async () => {
    const request = vi.spyOn(client, 'apiRequest')
    const pagesRequested = () =>
      request.mock.calls
        .filter(([path]) => path === '/unite-tree')
        .map(([, options]) => options?.query?.page)
    renderRoute('/unite-tree')

    await waitFor(() => expect(pagesRequested()).toEqual([0, 1]))
    await userEvent.click(screen.getByRole('button', { name: '다음 장식' }))

    await waitFor(() => expect(pagesRequested()).toEqual([0, 1, 2]))
  })

  it('공개 전에는 눌러도 내용을 열지 않고, 공개 후에는 편지와 전신 이미지를 보여 준다', async () => {
    const first = renderRoute('/unite-tree')
    await userEvent.click((await screen.findAllByRole('button', { name: /의 우표/ }))[0])
    const locked = await screen.findByRole('dialog')
    expect(within(locked).getByText('편지는 12월 25일에 열 수 있어요.')).toBeInTheDocument()
    first.unmount()

    localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute('/unite-tree')
    await userEvent.click((await screen.findAllByRole('button', { name: /의 우표/ }))[0])
    const dialog = await screen.findByRole('dialog')
    const letter = await within(dialog).findByText(/3년 동안 고마웠어/)
    expect(letter).toBeInTheDocument()
    expect(letter).toHaveClass('select-text')
    expect(within(dialog).getByRole('button', { name: '신고하기' })).toBeInTheDocument()
  })

  it('접수가 끝났으면 작별 편지 버튼은 대화상자만 바꾼다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      const response = await original(path, options)
      return path === '/unite-tree'
        ? { ...(response as UniteTreeResponse), acceptingLetters: false }
        : response
    })
    renderRoute('/unite-tree')

    await userEvent.click(await screen.findByRole('button', { name: '작별 편지 남기기' }))
    expect(screen.getByTestId('typed-text').parentElement).toHaveTextContent(
      '더이상 편지를 보낼 수 없는 듯하다...',
    )
    expect(screen.queryByRole('link', { name: '작별 편지 남기기' })).not.toBeInTheDocument()
  })

  it('마감 시각부터 작성 주소로 들어오면 트리로 돌아간다', async () => {
    vi.setSystemTime(new Date('2027-03-23T09:00:00+09:00'))
    const { router } = renderRoute('/unite-tree/write')
    await waitFor(() => expect(router.state.location.pathname).toBe('/unite-tree'))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('로그인했으면 신고하고, 랜딩에는 작별 트리 배너가 있다', async () => {
    localStorage.setItem('pokeletter:mock-revealed', 'true')
    mockLogin('kakao')
    renderRoute('/unite-tree')

    await userEvent.click((await screen.findAllByRole('button', { name: /의 우표/ }))[0])
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(await within(dialog).findByRole('button', { name: '신고하기' }))
    const confirm = await screen.findByRole('alertdialog')
    await userEvent.click(within(confirm).getByRole('button', { name: '신고하기' }))
    expect(await within(dialog).findByRole('status')).toHaveTextContent('신고했어요')
  })

  it('랜딩에는 유나이트 배너가 없고, 편지 보내기 → 유나이트로 들어온다', async () => {
    renderRoute('/')

    await screen.findByRole('link', { name: '편지 보내기' })
    expect(screen.queryByRole('link', { name: /유나이트 작별 트리/ })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: '편지 보내기' }))
    expect(await screen.findByRole('link', { name: '포켓몬 유나이트' })).toHaveAttribute(
      'href',
      '/unite-tree',
    )
  })
})

describe('유나이트 작별 편지 쓰기', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useUniteDraftStore.getState().clear()
  })

  async function fillAndSend(content = '고마웠어') {
    await userEvent.type(await screen.findByLabelText('닉네임'), '지우')
    await userEvent.type(screen.getByLabelText('편지'), content)
    await userEvent.click(screen.getByRole('button', { name: /^주력 포켓몬/ }))
    await userEvent.click((await screen.findAllByRole('button', { name: /No\./ }))[0])
    await userEvent.click(await screen.findByRole('button', { name: '보내기' }))
  }

  it('포켓몬을 고르고 보내면 5분 동안 다시 보낼 수 없다', async () => {
    const { router } = renderRoute('/unite-tree/write')
    await fillAndSend()

    expect(await screen.findByRole('heading', { name: '작별 편지를 보냈어요' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/unite-tree/sent')

    await userEvent.click(screen.getByRole('link', { name: '작별 트리 보기' }))
    await userEvent.click(await screen.findByRole('link', { name: '작별 편지 남기기' }))
    expect(
      await screen.findByText(/5분 00초 뒤에 다시 보낼 수 있어요|4분 \d\d초 뒤에/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled()
  })

  it('편지를 쓰기 시작하면 한 번만 세고, 내용은 보내지 않는다', async () => {
    window.dataLayer = []
    renderRoute('/unite-tree/write')

    await userEvent.type(await screen.findByLabelText('편지'), '고마웠어')

    const inputs = (window.dataLayer ?? []).filter((entry) => entry.event === 'letter_input')
    expect(inputs).toHaveLength(1)
    expect(JSON.stringify(window.dataLayer)).not.toContain('고마')
  })

  it('이미 대기 중이면 남은 시간을 보여 주고 보내기를 막는다', async () => {
    markUniteSent(new Date())
    renderRoute('/unite-tree/write')

    expect(await screen.findByText(/뒤에 다시 보낼 수 있어요/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled()
  })

  it('포켓몬은 무작위로 채워지고, 닉네임과 편지를 모두 써야 보내기가 켜진다', async () => {
    renderRoute('/unite-tree/write')

    const send = await screen.findByRole('button', { name: '보내기' })
    await waitFor(() => expect(useUniteDraftStore.getState().draft.uniteCharacterId).not.toBeNull())
    await userEvent.type(screen.getByLabelText('닉네임'), '지우')
    await userEvent.type(screen.getByLabelText('편지'), '  ')
    expect(send).toBeDisabled()

    await userEvent.type(screen.getByLabelText('편지'), '안녕')
    expect(send).toBeEnabled()
  })

  it('사칭 닉네임은 거절하고 입력은 남긴다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/unite-tree/letters'
        ? Promise.reject(new ApiError(400, { code: 'INAPPROPRIATE_NICKNAME', message: '사칭' }))
        : original(path, options),
    )
    renderRoute('/unite-tree/write')
    await fillAndSend()

    expect(await screen.findByText(/사용할 수 없는 닉네임이에요/)).toBeInTheDocument()
    expect(screen.getByLabelText('닉네임')).toHaveValue('지우')
    expect(screen.getByLabelText('편지')).toHaveValue('고마웠어')
  })

  it('욕설로 거절되면 고칠 때까지 보내지 않고, 고치면 같은 요청 번호로 마스킹을 허용해 보낸다', async () => {
    const original = client.apiRequest
    const requests: WriteUniteLetterRequest[] = []
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) => {
      if (path === '/unite-tree/letters') {
        const request = options?.body as WriteUniteLetterRequest
        requests.push(request)
        if (!request.allowMasking) {
          return Promise.reject(
            new ApiError(422, { code: 'INAPPROPRIATE_CONTENT', message: '부적절' }),
          )
        }
      }
      return original(path, options)
    })
    renderRoute('/unite-tree/write')
    await fillAndSend('나쁜 말')
    expect(await screen.findByRole('alert')).toHaveTextContent('전하기 어려운 표현이 있어요')

    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    expect(requests).toHaveLength(1)

    await userEvent.type(screen.getByLabelText('편지'), '!')
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    await screen.findByRole('heading', { name: '작별 편지를 보냈어요' })
    expect(requests).toHaveLength(2)
    expect(requests[1].allowMasking).toBe(true)
    expect(requests[1].requestId).toBe(requests[0].requestId)
  })

  it('요청이 너무 많으면 기다릴 시간을 알려 준다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/unite-tree/letters'
        ? Promise.reject(new ApiError(429, { code: 'TOO_MANY_REQUESTS', message: '많음' }, 42))
        : original(path, options),
    )
    renderRoute('/unite-tree/write')
    await fillAndSend()

    expect(await screen.findByRole('alert')).toHaveTextContent('잠시 후 다시 보내 주세요 (42초)')
    expect(screen.getByLabelText('편지')).toHaveValue('고마웠어')
  })
})
