import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'

import { apiRequest } from './client'
import type {
  AppConfigResponse,
  BallsResponse,
  CharactersResponse,
  CreateMessageRequest,
  CreateMessageResponse,
  CreateTreeResponse,
  LandingResponse,
  MeResponse,
  MyPublicLettersResponse,
  OwnerMessageResponse,
  PokemonTreeResponse,
  PokemonTreesResponse,
  PopularTreesResponse,
  PublicLetterResponse,
  ReplyView,
  TreeResponse,
  UniteCharactersResponse,
  UniteDecoration,
  UniteLetterResponse,
  UniteTreeResponse,
  WritePublicLetterRequest,
  WritePublicLetterResponse,
  WriteUniteLetterRequest,
} from './types'

/** 쿼리 키를 한곳에서 관리해 무효화할 때 오타를 막는다 */
export const queryKeys = {
  config: ['config'] as const,
  me: ['me'] as const,
  treeRoot: ['trees'] as const,
  tree: (treeId: string, page: number) => ['trees', treeId, page] as const,
  treeAll: (treeId: string) => ['trees', treeId] as const,
  characters: ['characters'] as const,
  balls: ['balls'] as const,
  uniteCharacters: ['unite-characters'] as const,
  uniteTreeAll: ['unite-tree'] as const,
  uniteTree: (page: number, size: number) => ['unite-tree', page, size] as const,
  uniteLetter: (letterId: number) => ['unite-tree', 'letters', letterId] as const,
  landing: ['landing'] as const,
  pokemonTrees: ['pokemon-trees'] as const,
  /** `pokemonTrees`로 시작해 트리 목록을 다시 받을 때 함께 새로 받는다 */
  popularTrees: ['pokemon-trees', 'popular'] as const,
  ownerMessage: (treeId: string, messageId: number) =>
    ['owner-message', treeId, messageId] as const,
  reply: (treeId: string, dexNo: number) => ['owner-reply', treeId, dexNo] as const,
  pokemonTree: (dexNo: number, page: number) => ['pokemon-trees', dexNo, page] as const,
  publicLetter: (dexNo: number, letterId: number) =>
    ['pokemon-trees', dexNo, 'letters', letterId] as const,
  myPublicLettersAll: ['me', 'public-letters'] as const,
  myPublicLetters: (treeId: string) => ['me', 'public-letters', treeId] as const,
}

export const configQuery = queryOptions({
  queryKey: queryKeys.config,
  queryFn: () => apiRequest<AppConfigResponse>('/config'),
  staleTime: Infinity,
})

export const meQuery = queryOptions({
  queryKey: queryKeys.me,
  queryFn: () => apiRequest<MeResponse>('/me'),
  retry: false,
})

export const treeQuery = (treeId: string, page: number) =>
  queryOptions({
    queryKey: queryKeys.tree(treeId, page),
    queryFn: () => apiRequest<TreeResponse>(`/trees/${treeId}`, { query: { page } }),
  })

export const createTree = (nickname: string) =>
  apiRequest<CreateTreeResponse>('/trees', { method: 'POST', body: { nickname } })

export const logout = () => apiRequest<void>('/auth/logout', { method: 'POST' })

/** 탈퇴 신청. 7일 동안 숨겼다가 지우고, 그 안에 다시 로그인하면 취소된다 (F-ACC-05, POL-PRV-03) */
export const withdraw = () => apiRequest<void>('/me', { method: 'DELETE' })

/** 캐릭터 목록은 한 번 받아 FE에서 거른다 (POL-CHR-08, 09) */
export const charactersQuery = queryOptions({
  queryKey: queryKeys.characters,
  queryFn: () => apiRequest<CharactersResponse>('/characters'),
  staleTime: Infinity,
})

export const ballsQuery = queryOptions({
  queryKey: queryKeys.balls,
  queryFn: () => apiRequest<BallsResponse>('/balls'),
  staleTime: Infinity,
})

export const createMessage = (treeId: string, request: CreateMessageRequest) =>
  apiRequest<CreateMessageResponse>(`/trees/${treeId}/messages`, {
    method: 'POST',
    body: request,
  })

/** 편지가 있는 포켓몬 목록. 트리 찾기에서 "트리 있음"과 편지 수를 보여 준다 (US-13) */
export const pokemonTreesQuery = queryOptions({
  queryKey: queryKeys.pokemonTrees,
  queryFn: () => apiRequest<PokemonTreesResponse>('/pokemon-trees'),
  staleTime: 60_000,
})

/** 포켓몬 트리 찾기의 인기 포켓몬. 서버가 3시간 구간마다 한 번 세어 고정한다 (POL-PUB-13, #271) */
export const popularTreesQuery = queryOptions({
  queryKey: queryKeys.popularTrees,
  queryFn: () => apiRequest<PopularTreesResponse>('/pokemon-trees/popular'),
  staleTime: 60_000,
})

/** 포켓몬 트리 보기. 로그인 여부에 따라 `me`가 달라진다 (US-16) */
export const pokemonTreeQuery = (dexNo: number, page: number) =>
  queryOptions({
    queryKey: queryKeys.pokemonTree(dexNo, page),
    queryFn: () => apiRequest<PokemonTreeResponse>(`/pokemon-trees/${dexNo}`, { query: { page } }),
  })

// 닫은 편지 본문은 5분 뒤 메모리에서 지운다.
export const letterCache = { staleTime: Infinity, gcTime: 5 * 60_000 }

/** 다른 사람의 편지는 열 때마다 작성자의 현재 공개 설정을 확인한다 */
export const publicLetterQuery = (dexNo: number, letterId: number, mine: boolean) =>
  queryOptions({
    queryKey: queryKeys.publicLetter(dexNo, letterId),
    queryFn: () => apiRequest<PublicLetterResponse>(`/pokemon-trees/${dexNo}/letters/${letterId}`),
    ...(mine ? letterCache : { staleTime: 0, gcTime: 0 }),
    retry: false,
  })

/** 내가 보낸 포켓몬 편지 (로그인, 공개 후). 최근 것부터 10통씩 (#406) */
export const myPublicLettersQuery = (treeId: string) =>
  infiniteQueryOptions({
    queryKey: queryKeys.myPublicLetters(treeId),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      apiRequest<MyPublicLettersResponse>('/me/public-letters', { query: { page: pageParam } }),
    getNextPageParam: ({ page }) =>
      page.number + 1 < page.totalPages ? page.number + 1 : undefined,
    staleTime: 60_000,
    retry: false,
  })

/** 공용 편지 신고 (로그인, CSRF). 사유는 없고, 다시 신고해도 같은 결과다 (명세 6장) */
export const reportPublicLetter = (letterId: number) =>
  apiRequest<void>(`/public-letters/${letterId}/reports`, { method: 'POST' })

/** 포켓몬에게 편지 쓰기 (로그인, CSRF). 같은 requestId로 다시 보내면 처음 편지를 돌려준다 (명세 6장) */
export const writePublicLetter = (dexNo: number, request: WritePublicLetterRequest) =>
  apiRequest<WritePublicLetterResponse>(`/pokemon-trees/${dexNo}/letters`, {
    method: 'POST',
    body: request,
  })

/** 내 트리의 포켓몬 답장 하나 열기 (트리 주인, CSRF, 공개 후). 처음 열면 기록되고, 다시 열어도 같은 응답이다 */
export const openReply = (treeId: string, dexNo: number) =>
  apiRequest<ReplyView>(`/trees/${treeId}/replies/${dexNo}/open`, { method: 'POST' })

/** 유나이트 트리 한 쪽에 보여 줄 우표 수. 화면 디자인으로 정하고 `size`로 요청한다 (명세 7장) */
export const UNITE_PAGE_SIZE = 10

/** 유나이트 포켓몬 목록은 한 번 받아 FE에서 거른다 (약 80개) */
export const uniteCharactersQuery = queryOptions({
  queryKey: queryKeys.uniteCharacters,
  queryFn: () => apiRequest<UniteCharactersResponse>('/unite-characters'),
  staleTime: Infinity,
})

/** 유나이트 작별 트리 보기. 로그인 없이 누구나 (US-17) */
export const uniteTreeQuery = (page: number) =>
  queryOptions({
    queryKey: queryKeys.uniteTree(page, UNITE_PAGE_SIZE),
    queryFn: () =>
      apiRequest<UniteTreeResponse>('/unite-tree', { query: { page, size: UNITE_PAGE_SIZE } }),
  })

/** 공개 후 우표를 눌러 편지 하나 열기 */
export const uniteLetterQuery = (letterId: number) =>
  queryOptions({
    queryKey: queryKeys.uniteLetter(letterId),
    queryFn: () => apiRequest<UniteLetterResponse>(`/unite-tree/letters/${letterId}`),
    ...letterCache,
  })

/** 작별 편지 쓰기 (로그인 없음). 같은 requestId로 다시 보내면 처음 편지를 돌려준다 */
export const writeUniteLetter = (request: WriteUniteLetterRequest) =>
  apiRequest<UniteDecoration>('/unite-tree/letters', { method: 'POST', body: request })

/** 유나이트 편지 신고 (로그인, CSRF). 포켓몬 편지 신고와 같다 */
export const reportUniteLetter = (letterId: number) =>
  apiRequest<void>(`/unite-letters/${letterId}/reports`, { method: 'POST' })

/** 받은 메시지 삭제 (트리 주인, CSRF). 공개 전에도 되고 즉시 영구 삭제다. 포켓몬 답장은 지울 수 없다 (POL-MSG-06) */
export const deleteMessage = (treeId: string, messageId: number) =>
  apiRequest<void>(`/trees/${treeId}/messages/${messageId}`, { method: 'DELETE' })

/** 내 트리의 친구 메시지 하나 열기 (트리 주인, 공개 후). 포켓몬과 내용을 받는다 */
export const ownerMessageQuery = (treeId: string, messageId: number) =>
  queryOptions({
    queryKey: queryKeys.ownerMessage(treeId, messageId),
    queryFn: () => apiRequest<OwnerMessageResponse>(`/trees/${treeId}/messages/${messageId}`),
    ...letterCache,
  })

/** 랜딩 인기 트리. 서버가 3시간 구간마다 한 번 세어 고정한다 (POL-LND-01) */
export const landingQuery = queryOptions({
  queryKey: queryKeys.landing,
  queryFn: () => apiRequest<LandingResponse>('/landing'),
  staleTime: 60_000,
})
