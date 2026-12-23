import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { ApiError } from '@/api/client'
import type { TreeResponse } from '@/api/types'
import { emptyDraft, useDraftStore } from '@/stores/messageDraft'
import { renderRoute } from '@/test/render'

const TREE_ID = 'demoTree01'
const WRITE = `/t/${TREE_ID}/write`

function setDraft(patch: Partial<typeof emptyDraft>) {
  useDraftStore.getState().update(TREE_ID, patch)
}

/** 메시지 전송 요청만 가로챈다. 나머지는 목 API로 보낸다 */
function interceptSend(handler: (body: unknown) => Promise<unknown>) {
  const original = client.apiRequest
  return vi
    .spyOn(client, 'apiRequest')
    .mockImplementation((path, options) =>
      path.endsWith('/messages') ? (handler(options?.body) as never) : original(path, options),
    )
}

/** 볼·포켓몬 목록을 받아 보내기 버튼이 켜질 때까지 기다린다 */
async function findSendButton() {
  const button = await screen.findByRole('button', { name: '보내기' })
  await waitFor(() => expect(button).toBeEnabled())
  return button
}

describe('WritePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    [false, '12월 25일에 트리 주인이 열어 볼 수 있어요.'],
    [true, '트리 주인이 바로 읽을 수 있어요.'],
  ] as const)('전송 완료 화면이 트리 공개 여부를 따른다 (%s)', async (revealed, text) => {
    if (revealed) localStorage.setItem('pokeletter:mock-revealed', 'true')
    renderRoute(`/t/${TREE_ID}/sent`)
    expect(await screen.findByText(text)).toBeInTheDocument()
  })

  it('포켓몬과 볼은 화면을 열 때 무작위로 채우고, 랜덤으로 보내기 체크는 없다', async () => {
    renderRoute(WRITE)

    await screen.findByRole('button', { name: '보내기' })
    await waitFor(() => {
      const draft = useDraftStore.getState().drafts[TREE_ID]
      expect(draft?.characterId).not.toBeNull()
      expect(draft?.ballId).not.toBeNull()
    })
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('쓰던 내용을 복구하고, 보내면 완료 화면으로 가며 임시 저장을 지운다', async () => {
    setDraft({ nickname: '이슬', content: '메리 크리스마스!', characterId: 13300 })
    const { router } = renderRoute(WRITE)

    expect(await screen.findByLabelText('닉네임')).toHaveValue('이슬')
    expect(screen.getByText('9/500')).toBeInTheDocument()
    await userEvent.click(await findSendButton())

    expect(
      await screen.findByRole('heading', { name: '이브이와 함께 보냈어요' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/t/${TREE_ID}/sent`)
    expect(useDraftStore.getState().drafts[TREE_ID]).toBeUndefined()
  })

  it('이로치를 고르면 shiny로 보내고 완료 화면에 "색이 다른"을 붙인다', async () => {
    setDraft({ nickname: '웅이', content: '안녕', characterId: 2500, shiny: true })
    const bodies: unknown[] = []
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) => {
      if (path.endsWith('/messages')) bodies.push(options?.body)
      return original(path, options)
    })
    renderRoute(WRITE)

    await userEvent.click(await findSendButton())

    expect(
      await screen.findByRole('heading', { name: '색이 다른 피카츄와 함께 보냈어요' }),
    ).toBeInTheDocument()
    expect(bodies[0]).toEqual(expect.objectContaining({ characterId: 2500, shiny: true }))
    expect(bodies[0]).not.toHaveProperty('random')
  })

  it('닉네임과 내용이 비어 있거나 공백뿐이면 보내기가 꺼져 있다', async () => {
    renderRoute(WRITE)

    const send = await screen.findByRole('button', { name: '보내기' })
    await userEvent.type(screen.getByLabelText('닉네임'), '  ')
    await userEvent.type(screen.getByLabelText('편지'), '안녕')
    expect(send).toBeDisabled()

    await userEvent.type(screen.getByLabelText('닉네임'), '지우')
    await waitFor(() => expect(send).toBeEnabled())

    await userEvent.clear(screen.getByLabelText('편지'))
    expect(send).toBeDisabled()
  })

  it('욕설로 거절되면 같은 내용은 다시 보내지 않고, 고치면 마스킹 허용으로 보낸다 (POL-FLT-07)', async () => {
    setDraft({ nickname: '로켓단', content: '나쁜 말', characterId: 2500 })
    const bodies: unknown[] = []
    interceptSend(async (body) => {
      bodies.push(body)
      if (bodies.length === 1) {
        throw new ApiError(422, { code: 'INAPPROPRIATE_CONTENT', message: '부적절' })
      }
      return {
        messageId: 1,
        nickname: '로켓단',
        ball: { ballId: 4, name: '몬스터볼', imageUrl: '' },
        shiny: false,
        character: { characterId: 2500, name: '피카츄', imageUrl: '' },
      }
    })
    renderRoute(WRITE)
    const send = await findSendButton()

    await userEvent.click(send)
    expect(await screen.findByRole('alert')).toHaveTextContent('전하기 어려운 표현이 있어요')
    expect(bodies).toEqual([expect.objectContaining({ allowMasking: false })])

    await userEvent.click(send)
    expect(bodies).toHaveLength(1)

    await userEvent.type(screen.getByLabelText('편지'), '!')
    await userEvent.click(send)
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toEqual(expect.objectContaining({ allowMasking: true, content: '나쁜 말!' }))
  })

  it('너무 자주 보내면 남은 시간을 안내하고 쓰던 내용을 남긴다', async () => {
    setDraft({ nickname: '로켓단', content: '또 보냄', characterId: 2500 })
    interceptSend(async () => {
      throw new ApiError(429, { code: 'TOO_MANY_REQUESTS', message: '' }, 42)
    })
    renderRoute(WRITE)

    await userEvent.click(await findSendButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('잠시 후 다시 보내 주세요 (42초)')
    expect(screen.getByLabelText('편지')).toHaveValue('또 보냄')
    expect(useDraftStore.getState().drafts[TREE_ID]?.content).toBe('또 보냄')
    expect(screen.getByRole('button', { name: '보내기' })).toBeEnabled()
  })

  it('1/31 이후 작성 주소로 들어오면 트리로 돌려보낸다 (F-OPS-10)', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation(async (path, options) => {
      const response = await original(path, options)
      return path === `/trees/${TREE_ID}`
        ? { ...(response as TreeResponse), acceptingLetters: false }
        : response
    })
    const { router } = renderRoute(WRITE)

    await waitFor(() => expect(router.state.location.pathname).toBe(`/t/${TREE_ID}`))
    expect(await screen.findByRole('button', { name: '편지 남기기' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '보내기' })).not.toBeInTheDocument()
  })

  it('쓰는 사이 1/31이 지나 거절되면 마감을 안내하고 쓰던 내용을 남긴다 (F-OPS-10)', async () => {
    setDraft({ nickname: '지우', content: '늦은 편지', characterId: 2500 })
    interceptSend(async () => {
      throw new ApiError(403, { code: 'LETTERS_CLOSED', message: '' })
    })
    renderRoute(WRITE)

    await userEvent.click(await findSendButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('이제 편지를 보낼 수 없어요')
    expect(screen.getByLabelText('편지')).toHaveValue('늦은 편지')
    expect(useDraftStore.getState().drafts[TREE_ID]?.content).toBe('늦은 편지')
  })

  it('중복 저장 방지 번호(requestId)를 보내고, 실패 후 다시 보내도 같은 번호를 쓴다', async () => {
    setDraft({ nickname: '이슬', content: '안녕', characterId: 13300 })
    const requests: Array<{ requestId?: string }> = []
    let fail = true
    interceptSend(async (body) => {
      requests.push(body as { requestId?: string })
      if (fail) throw new ApiError(500, { code: 'INTERNAL_ERROR', message: '오류' })
      return {
        messageId: 1,
        nickname: '이슬',
        ball: { ballId: 4, name: '몬스터볼', imageUrl: '' },
        shiny: false,
        character: { characterId: 13300, name: '이브이', imageUrl: '' },
      }
    })
    renderRoute(WRITE)

    await userEvent.click(await findSendButton())
    expect(await screen.findByRole('alert')).toHaveTextContent('전송하지 못했어요')
    fail = false
    await userEvent.click(screen.getByRole('button', { name: '보내기' }))
    await screen.findByRole('heading', { name: '이브이와 함께 보냈어요' })

    expect(requests).toHaveLength(2)
    expect(requests[0].requestId).toMatch(/^[0-9a-f-]{36}$/)
    expect(requests[1].requestId).toBe(requests[0].requestId)
    // 성공하면 초안과 함께 번호도 지운다
    expect(useDraftStore.getState().drafts[TREE_ID]).toBeUndefined()
  })

  it('빠르게 두 번 눌러도 한 번만 보낸다', async () => {
    setDraft({ nickname: '이슬', content: '안녕', characterId: 13300 })
    let sent = 0
    interceptSend(async () => {
      sent += 1
      await new Promise((resolve) => setTimeout(resolve, 200))
      return {
        messageId: 1,
        nickname: '이슬',
        ball: { ballId: 4, name: '몬스터볼', imageUrl: '' },
        shiny: false,
        character: { characterId: 13300, name: '이브이', imageUrl: '' },
      }
    })
    renderRoute(WRITE)

    const send = await findSendButton()
    await userEvent.dblClick(send)
    await screen.findByRole('heading', { name: '이브이와 함께 보냈어요' })

    expect(sent).toBe(1)
  })
})
