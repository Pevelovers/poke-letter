import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as client from '@/api/client'
import { renderRoute } from '@/test/render'

describe('LandingPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('서비스 소개, 공개일, 비공식 고지를 보여 준다', async () => {
    renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByText(/12월 25일에 열려요/)).not.toBeInTheDocument()
    // 헤더: 메인 타이틀(서비스 이름)과 가운데 서브 타이틀. D-day는 두지 않는다
    expect(screen.getByText(/키우미집에서 맞이하는 크리스마스/)).toBeInTheDocument()
    expect(screen.queryByText(/^D-(\d+|DAY)$/)).not.toBeInTheDocument()
    expect(screen.getByText('비공식 팬 프로젝트')).toBeInTheDocument()
    expect(screen.getByText(/pokeletter\.contact@gmail\.com/)).toBeInTheDocument()
  })

  it('시작 버튼을 누르면 로그인 화면으로 간다', async () => {
    const { router } = renderRoute('/')

    await userEvent.click(await screen.findByRole('link', { name: '내 트리 만들기' }))

    expect(router.state.location.pathname).toBe('/login')
  })

  it('지금 인기 있는 포켓몬 트리를 장식과 함께 보여 주고, 그 포켓몬이 트리 바닥을 걷는다', async () => {
    renderRoute('/')

    // 목 데이터는 피카츄 편지가 가장 많다
    const walker = await screen.findByRole('img', { name: '피카츄' })
    // 제목·편지 수 문구는 없앴다
    expect(screen.queryByText('지금 인기 있는 포켓몬 트리')).not.toBeInTheDocument()
    expect(screen.queryByText(/편지 \d+통/)).not.toBeInTheDocument()
    expect(walker.closest('.pokemon-walker')).not.toBeNull()
    expect((await screen.findAllByRole('img', { name: '몬스터볼' })).length).toBeGreaterThan(0)

    await userEvent.click(screen.getByRole('link', { name: '피카츄 트리 보러 가기' }))
    expect(await screen.findByRole('heading', { name: '피카츄 트리' })).toBeInTheDocument()
  })

  it('포켓몬 트리가 하나도 없으면 빈 트리와 첫 편지 안내를 보여 준다', async () => {
    const original = client.apiRequest
    vi.spyOn(client, 'apiRequest').mockImplementation((path, options) =>
      path === '/landing' ? Promise.resolve({ popular: null } as never) : original(path, options),
    )
    renderRoute('/')

    expect(await screen.findByText(/아직 포켓몬 트리가 없어요/)).toBeInTheDocument()
    expect(document.querySelector('.pokemon-walker')).toBeNull()
  })

  it('예전 소개 문구는 보이지 않는다', async () => {
    renderRoute('/')
    await screen.findByRole('heading', { level: 1 })
    expect(
      screen.queryByText(/친구들이 포켓몬과 메시지를 담은 볼을 달아 줘요/),
    ).not.toBeInTheDocument()
  })
})
