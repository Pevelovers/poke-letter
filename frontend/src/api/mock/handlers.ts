import type {
  AppConfigResponse,
  BallsResponse,
  CharactersResponse,
  CharacterView,
  Companion,
  CreateMessageRequest,
  CreateMessageResponse,
  CreateTreeRequest,
  CreateTreeResponse,
  LoginProvider,
  LandingResponse,
  MeResponse,
  MyPublicLettersResponse,
  OwnerMessageResponse,
  PokemonTreeResponse,
  PokemonTreesResponse,
  PopularTreesResponse,
  PokemonView,
  PublicLetterQuota,
  PublicLetterResponse,
  ReplyDecoration,
  ReplyView,
  WritePublicLetterRequest,
  WritePublicLetterResponse,
  TreeResponse,
  UniteCharactersResponse,
  UniteDecoration,
  UniteLetterResponse,
  UniteTreeResponse,
  WriteUniteLetterRequest,
} from '../types'
import { ApiError } from '@/api/client'
import { LETTERS_CLOSE_AT, UNITE_CLOSE_AT } from '@/config/season'
import { appNow } from '@/lib/dev-clock'
import { LETTER_WINDOW_MS, letterWindow } from '@/lib/time'

import { mockCharacters } from './characters'
import {
  mockBalls,
  mockPublicLetters,
  mockUniteCharacters,
  mockUniteLetters,
  type MockPublicLetter,
  type MockUniteLetter,
} from './fixtures'
import {
  findOwnedTree,
  isMockRevealed,
  loadMockState,
  saveMockState,
  type MockMessage,
  type MockState,
} from './db'

/**
 * 백엔드가 준비되기 전에 쓰는 목 API.
 * 약속: 요청은 항상 성공(2xx)한다고 가정하고 api-spec.md 형식대로 응답한다.
 * 에러 응답 처리는 화면 테스트에서 ApiError를 직접 만들어 확인한다.
 */

const MOCK_DELAY_MS = 300
const PAGE_SIZE = 10
const MAX_MESSAGES = 200
const REVEAL_AT = '2026-12-25T00:00:00+09:00'

type Handler = (
  state: MockState,
  params: string[],
  body: unknown,
  query: URLSearchParams,
) => unknown

const routes: Array<[method: string, pattern: RegExp, handler: Handler]> = [
  [
    'GET',
    /^\/config$/,
    (): AppConfigResponse => ({
      revealAt: REVEAL_AT,
      serverTime: appNow().toISOString(),
      loginProviders: ['google', 'kakao', 'naver'],
      characterPack: 'pokemon',
      notice: null,
      uniteCloseAt: UNITE_CLOSE_AT,
    }),
  ],
  [
    'GET',
    /^\/me$/,
    (state): MeResponse => {
      // 로그아웃한 뒤에는 실제 서버처럼 401을 준다 (랜딩 "편지 받기"가 로그인 화면으로 가는지 확인할 수 있게)
      if (state.loggedOut) {
        throw new ApiError(401, { code: 'UNAUTHORIZED', message: '로그인이 필요해요' })
      }
      // 처음 접속했을 때는 로그인된 것으로 응답한다. 로그인 버튼을 누르지 않았으면 카카오로 본다
      const provider = state.provider ?? 'kakao'
      const tree = findOwnedTree({ ...state, provider })
      // 목은 7일 유예를 흉내 내지 않는다: 탈퇴 뒤 다시 들어오면 곧바로 "취소됨"으로 본다
      const withdrawalCancelled = state.withdrawnProvider === provider
      if (withdrawalCancelled) saveMockState({ ...state, withdrawnProvider: null })
      return {
        withdrawalCancelled,
        pokemonLettersPrivate: state.pokemonLettersPrivate?.[provider] ?? true,
        pokemonLettersAsked: state.pokemonLettersPrivate?.[provider] !== undefined,
        provider,
        nickname: tree?.ownerNickname ?? null,
        tree: tree
          ? {
              treeId: tree.treeId,
              ownerNickname: tree.ownerNickname,
              messageCount: tree.messages.length,
            }
          : null,
      }
    },
  ],
  [
    'PATCH',
    /^\/me\/settings$/,
    (state, _params, body) => {
      if (state.loggedOut || !state.provider) {
        throw new ApiError(401, { code: 'UNAUTHORIZED', message: '로그인이 필요해요' })
      }
      const value = (body as { pokemonLettersPrivate?: unknown } | null)?.pokemonLettersPrivate
      if (typeof value !== 'boolean') {
        throw new ApiError(400, { code: 'INVALID_INPUT', message: 'pokemonLettersPrivate' })
      }
      saveMockState({
        ...state,
        pokemonLettersPrivate: { ...state.pokemonLettersPrivate, [state.provider]: value },
      })
      return { pokemonLettersPrivate: value }
    },
  ],
  [
    'DELETE',
    /^\/me$/,
    (state) => {
      saveMockState({
        ...state,
        provider: null,
        loggedOut: true,
        withdrawnProvider: state.provider ?? 'kakao',
      })
      return undefined
    },
  ],
  [
    'POST',
    /^\/auth\/logout$/,
    (state) => {
      saveMockState({ ...state, provider: null, loggedOut: true })
      return undefined
    },
  ],
  [
    'POST',
    /^\/trees$/,
    (state, _params, body): CreateTreeResponse => {
      if (appNow().getTime() >= LETTERS_CLOSE_AT) {
        throw new ApiError(403, {
          code: 'TREE_CREATION_CLOSED',
          message: '새 트리는 만들 수 없어요.',
        })
      }
      const provider = state.provider ?? 'kakao'
      const existing = findOwnedTree({ ...state, provider })
      const nickname = (body as CreateTreeRequest).nickname.trim()
      const tree = existing ?? {
        treeId: randomTreeId(),
        ownerNickname: nickname,
        ownerProvider: provider,
        messages: [],
      }
      saveMockState({ ...state, provider, trees: { ...state.trees, [tree.treeId]: tree } })
      return {
        treeId: tree.treeId,
        ownerNickname: tree.ownerNickname,
        shareUrl: shareUrl(tree.treeId),
      }
    },
  ],
  [
    'PATCH',
    /^\/trees\/([A-Za-z0-9]{10})\/settings$/,
    (state, [treeId], body) => {
      const tree = state.trees[treeId]
      if (!tree?.ownerProvider || tree.ownerProvider !== state.provider || state.loggedOut) {
        throw new ApiError(403, { code: 'FORBIDDEN', message: '권한이 없어요.' })
      }
      const hideMessageCount = (body as { hideMessageCount?: unknown })?.hideMessageCount
      if (typeof hideMessageCount !== 'boolean')
        throw new ApiError(400, { code: 'INVALID_INPUT', message: '입력값을 확인해 주세요.' })
      saveMockState({
        ...state,
        trees: { ...state.trees, [treeId]: { ...tree, hideMessageCount } },
      })
      return { hideMessageCount }
    },
  ],
  [
    'GET',
    /^\/trees\/([A-Za-z0-9]{10})\/collection$/,
    (state, [treeId]) => {
      const tree = state.trees[treeId]
      if (!tree || !state.provider || tree.ownerProvider !== state.provider) {
        throw new ApiError(403, { code: 'FORBIDDEN', message: '권한이 없어요.' })
      }
      if (!isMockRevealed(REVEAL_AT)) {
        throw new ApiError(403, { code: 'NOT_REVEALED', message: '아직 공개 전이에요.' })
      }
      // 목 트리의 편지는 받은 순서이고 캐릭터 번호는 도감·폼 순서다.
      const groups = new Map<string, MockMessage[]>()
      for (const message of tree.messages) {
        const key = `${message.characterId}-${message.shiny}`
        const group = groups.get(key)
        if (group) group.push(message)
        else groups.set(key, [message])
      }
      const items = [...groups.values()]
        .map((group) => ({
          character: characterView(group[0]),
          shiny: group[0].shiny,
          times: group.length,
          senders: group.map((message) => message.nickname),
          firstReceivedAt: group[0].createdAt,
        }))
        .sort(
          (a, b) =>
            a.character.characterId - b.character.characterId || Number(a.shiny) - Number(b.shiny),
        )
      return { items, distinctCount: items.length }
    },
  ],
  [
    'GET',
    /^\/trees\/([A-Za-z0-9]{10})$/,
    (state, [treeId], _body, query): TreeResponse => {
      const tree = state.trees[treeId] ?? {
        treeId,
        ownerNickname: '친구',
        ownerProvider: null,
        messages: [],
      }
      const page = Number(query.get('page') ?? 0)
      const totalPages = Math.max(1, Math.ceil(tree.messages.length / PAGE_SIZE))
      const revealed = isMockRevealed(REVEAL_AT)
      const isOwner = tree.ownerProvider !== null && tree.ownerProvider === state.provider
      const hideMessageCount = tree.hideMessageCount ?? false
      if (hideMessageCount && !isOwner) {
        return {
          treeId,
          ownerNickname: tree.ownerNickname,
          isOwner,
          hideMessageCount,
          revealed,
          acceptingLetters: appNow().getTime() < LETTERS_CLOSE_AT,
          full: tree.messages.length >= MAX_MESSAGES,
          companions: companionsOf(state, isOwner),
          decorations: Array.from({ length: PAGE_SIZE }, () => ({
            ball: mockBalls[Math.floor(Math.random() * mockBalls.length)],
          })),
        }
      }
      return {
        treeId: tree.treeId,
        ownerNickname: tree.ownerNickname,
        hideMessageCount,
        isOwner,
        revealed,
        acceptingLetters: appNow().getTime() < LETTERS_CLOSE_AT,
        messageCount: tree.messages.length,
        full: tree.messages.length >= MAX_MESSAGES,
        decorations: [...tree.messages]
          .sort(
            (a, b) =>
              Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.messageId - a.messageId,
          )
          .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
          .map((message) => ({
            messageId: message.messageId,
            nickname: message.nickname,
            ball: message.ball,
            shiny: message.shiny,
            // 공개 전에는 어떤 포켓몬인지 내려주지 않는다 (POL-RVL-01)
            character: revealed ? characterView(message) : null,
            createdAt: message.createdAt,
          })),
        companions: companionsOf(state, isOwner),
        ...(isOwner && { replies: revealed ? replyDecorations(state) : [] }),
        page: { number: page, size: PAGE_SIZE, totalPages },
      }
    },
  ],
  [
    'GET',
    /^\/characters$/,
    (): CharactersResponse => ({ pack: 'pokemon', characters: mockCharacters }),
  ],
  [
    'POST',
    /^\/trees\/([A-Za-z0-9]{10})\/messages$/,
    (state, [treeId], body): CreateMessageResponse => {
      if (appNow().getTime() >= LETTERS_CLOSE_AT) {
        throw new ApiError(403, { code: 'LETTERS_CLOSED', message: 'LETTERS_CLOSED' })
      }
      const request = body as CreateMessageRequest
      const tree = state.trees[treeId] ?? {
        treeId,
        ownerNickname: '친구',
        ownerProvider: null,
        messages: [],
      }
      const ball = mockBalls.find((item) => item.ballId === request.ballId) ?? mockBalls[0]
      // 같은 requestId면 새로 저장하지 않고 처음 편지를 돌려준다 (명세 #81)
      const duplicate = tree.messages.find((item) => item.requestId === request.requestId)
      if (duplicate) {
        return {
          messageId: duplicate.messageId,
          nickname: duplicate.nickname,
          ball: duplicate.ball,
          shiny: duplicate.shiny,
          character: characterView(duplicate),
        }
      }
      const message: MockMessage = {
        requestId: request.requestId,
        messageId: state.nextMessageId,
        nickname: request.nickname,
        content: request.content,
        characterId: request.characterId,
        shiny: request.shiny,
        ball,
        createdAt: appNow().toISOString(),
      }
      saveMockState({
        ...state,
        nextMessageId: state.nextMessageId + 1,
        trees: { ...state.trees, [treeId]: { ...tree, messages: [...tree.messages, message] } },
      })
      return {
        messageId: message.messageId,
        nickname: message.nickname,
        ball,
        shiny: message.shiny,
        character: characterView(message),
      }
    },
  ],
  ['GET', /^\/balls$/, (): BallsResponse => ({ pack: 'pokemon', balls: mockBalls })],
  [
    'GET',
    /^\/landing$/,
    (state): LandingResponse => {
      // 목은 서버의 3시간 구간 집계를 흉내 낸다: 방금 끝난 구간 1등, 없으면 누적 1등
      const letters = publicLettersOf(state)
      if (letters.length === 0) return { popular: null }
      const current = letterWindow(appNow())
      const from = new Date(current.start.getTime() - LETTER_WINDOW_MS)
      const inWindow = letters.filter((letter) => {
        const at = Date.parse(letter.createdAt)
        return at >= from.getTime() && at < current.start.getTime()
      })
      const top = (list: MockPublicLetter[]) => {
        const counts = new Map<number, number>()
        for (const letter of list) counts.set(letter.dexNo, (counts.get(letter.dexNo) ?? 0) + 1)
        return [...counts].sort((a, b) => b[1] - a[1])[0]
      }
      const recent = inWindow.length > 0
      const [dexNo, letterCount] = top(recent ? inWindow : letters)
      return {
        popular: {
          pokemon: pokemonView(dexNo),
          letterCount,
          basis: recent ? 'RECENT' : 'ALL_TIME',
          from: recent ? from.toISOString() : null,
          to: recent ? current.start.toISOString() : null,
        },
      }
    },
  ],
  [
    'GET',
    /^\/pokemon-trees\/popular$/,
    (state): PopularTreesResponse => {
      // 목은 서버 집계를 흉내 낸다: 방금 끝난 3시간 구간의 편지 수로 1·1·2·3위 방식 3위까지,
      // 순위 → 누적 → 도감 번호 순으로 많아야 5개. 구간에 편지가 없으면 누적 기준 (POL-PUB-13)
      const letters = publicLettersOf(state)
      const countBy = (list: MockPublicLetter[]) => {
        const counts = new Map<number, number>()
        for (const letter of list) counts.set(letter.dexNo, (counts.get(letter.dexNo) ?? 0) + 1)
        return counts
      }
      const allTime = countBy(letters)
      if (letters.length === 0) return { basis: 'ALL_TIME', from: null, to: null, trees: [] }
      const current = letterWindow(appNow())
      const from = new Date(current.start.getTime() - LETTER_WINDOW_MS)
      const inWindow = letters.filter((letter) => {
        const at = Date.parse(letter.createdAt)
        return at >= from.getTime() && at < current.start.getTime()
      })
      const recent = inWindow.length > 0
      const ranked = [...countBy(recent ? inWindow : letters)].sort((a, b) => b[1] - a[1])
      const trees: PopularTreesResponse['trees'] = []
      let rank = 0
      let previous = -1
      for (const [dexNo, count] of ranked) {
        if (count !== previous) {
          rank += 1
          previous = count
        }
        if (rank > 3) break
        trees.push({ rank, dexNo, letterCount: allTime.get(dexNo) ?? 0 })
      }
      trees.sort((a, b) => a.rank - b.rank || b.letterCount - a.letterCount || a.dexNo - b.dexNo)
      return {
        basis: recent ? 'RECENT' : 'ALL_TIME',
        from: recent ? from.toISOString() : null,
        to: recent ? current.start.toISOString() : null,
        trees: trees.slice(0, 5),
      }
    },
  ],
  [
    'GET',
    /^\/pokemon-trees$/,
    (state): PokemonTreesResponse => {
      const counts = new Map<number, number>()
      for (const letter of publicLettersOf(state)) {
        counts.set(letter.dexNo, (counts.get(letter.dexNo) ?? 0) + 1)
      }
      return {
        trees: [...counts]
          .map(([dexNo, letterCount]) => ({ dexNo, letterCount }))
          .sort((a, b) => b.letterCount - a.letterCount),
      }
    },
  ],
  [
    'GET',
    /^\/pokemon-trees\/(\d+)$/,
    (state, [dexText], _body, query): PokemonTreeResponse => {
      const dexNo = Number(dexText)
      const page = Number(query.get('page') ?? 0)
      // 최근 편지부터 (US-16)
      const letters = lettersOf(state, dexNo).toReversed()
      const loggedIn = state.provider !== null
      return {
        pokemon: pokemonView(dexNo),
        revealed: isMockRevealed(REVEAL_AT),
        acceptingLetters: appNow().getTime() < LETTERS_CLOSE_AT,
        letterCount: letters.length,
        decorations: letters
          .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
          .map((letter) => publicDecoration(letter, state)),
        ...(loggedIn && { me: quota(state, dexNo) }),
        page: {
          number: page,
          size: PAGE_SIZE,
          totalPages: Math.max(1, Math.ceil(letters.length / PAGE_SIZE)),
        },
      }
    },
  ],
  [
    'GET',
    /^\/pokemon-trees\/(\d+)\/letters\/(\d+)$/,
    (state, [dexText, letterText]): PublicLetterResponse => {
      const letter = lettersOf(state, Number(dexText)).find(
        (item) => item.letterId === Number(letterText),
      )
      if (!isMockRevealed(REVEAL_AT))
        throw new ApiError(403, {
          code: 'NOT_REVEALED',
          message: '편지는 12월 25일에 열 수 있어요.',
        })
      if (!letter)
        throw new ApiError(404, { code: 'LETTER_NOT_FOUND', message: '목 공용 편지가 없습니다' })
      const { locked, ...decoration } = publicDecoration(letter, state)
      if (locked)
        throw new ApiError(403, {
          code: 'LETTER_PRIVATE',
          message: '쓴 사람만 볼 수 있는 편지예요.',
        })
      return { ...decoration, content: letter.content }
    },
  ],
  [
    'GET',
    /^\/me\/public-letters$/,
    (state, _params, _body, query): MyPublicLettersResponse => {
      if (state.loggedOut) {
        throw new ApiError(401, { code: 'UNAUTHORIZED', message: '로그인이 필요해요' })
      }
      if (!isMockRevealed(REVEAL_AT))
        throw new ApiError(403, {
          code: 'NOT_REVEALED',
          message: '편지는 12월 25일에 열 수 있어요.',
        })
      // 실제 서버처럼 내가 쓴 편지만 최근 것부터 10통씩 준다. 로그인 버튼을 누르지 않았으면 카카오로 본다 (GET /me와 같음)
      const viewer = { ...state, provider: state.provider ?? 'kakao' }
      const mine = publicLettersOf(state)
        .filter((letter) => isMine(letter, viewer))
        .toSorted(
          (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.letterId - a.letterId,
        )
      const page = Number(query.get('page') ?? 0)
      return {
        letters: mine
          .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
          .map(({ letterId, dexNo, content, ball, createdAt }) => ({
            letterId,
            pokemon: pokemonView(dexNo),
            content,
            ball,
            createdAt,
          })),
        page: { number: page, size: PAGE_SIZE, totalPages: Math.ceil(mine.length / PAGE_SIZE) },
      }
    },
  ],
  ['POST', /^\/public-letters\/(\d+)\/reports$/, (): undefined => undefined],
  ['POST', /^\/unite-letters\/(\d+)\/reports$/, (): undefined => undefined],
  [
    'GET',
    /^\/unite-characters$/,
    (): UniteCharactersResponse => ({ characters: mockUniteCharacters }),
  ],
  [
    'GET',
    /^\/unite-tree$/,
    (state, _params, _body, query): UniteTreeResponse => {
      const page = Number(query.get('page') ?? 0)
      const size = Number(query.get('size') ?? 20)
      // 최근 편지부터 (명세 7장)
      const letters = uniteLettersOf(state).toReversed()
      return {
        revealed: isMockRevealed(REVEAL_AT),
        acceptingLetters: appNow().getTime() < Date.parse(UNITE_CLOSE_AT),
        closeAt: UNITE_CLOSE_AT,
        letterCount: letters.length,
        decorations: letters.slice(page * size, (page + 1) * size).map(uniteDecoration),
        page: { number: page, size, totalPages: Math.max(1, Math.ceil(letters.length / size)) },
      }
    },
  ],
  [
    'GET',
    /^\/unite-tree\/letters\/(\d+)$/,
    (state, [letterText]): UniteLetterResponse => {
      const letter = uniteLettersOf(state).find((item) => item.letterId === Number(letterText))
      if (!letter) throw new Error('목 유나이트 편지가 없습니다')
      return { ...uniteDecoration(letter), content: letter.content }
    },
  ],
  [
    'POST',
    /^\/unite-tree\/letters$/,
    (state, _params, body): UniteDecoration => {
      if (appNow().getTime() >= Date.parse(UNITE_CLOSE_AT)) {
        throw new ApiError(403, { code: 'LETTERS_CLOSED', message: 'LETTERS_CLOSED' })
      }
      // 목은 도배·사칭 닉네임 에러를 내지 않는다 (요청은 성공한다는 약속). 에러 화면은 테스트에서 확인한다
      const request = body as WriteUniteLetterRequest
      const letters = uniteLettersOf(state)
      const existing = letters.find((letter) => letter.requestId === request.requestId)
      const letter: MockUniteLetter = existing ?? {
        letterId: Math.max(...letters.map((item) => item.letterId)) + 1,
        nickname: request.nickname,
        content: request.content,
        uniteCharacterId: request.uniteCharacterId,
        requestId: request.requestId,
        createdAt: appNow().toISOString(),
      }
      if (!existing) saveMockState({ ...state, uniteLetters: [...letters, letter] })
      return uniteDecoration(letter)
    },
  ],
  [
    'DELETE',
    /^\/trees\/([A-Za-z0-9]{10})\/messages\/(\d+)$/,
    (state, [treeId, messageText]): undefined => {
      const tree = state.trees[treeId]
      if (tree) {
        const messages = tree.messages.filter((item) => item.messageId !== Number(messageText))
        saveMockState({ ...state, trees: { ...state.trees, [treeId]: { ...tree, messages } } })
      }
      return undefined
    },
  ],
  [
    'GET',
    /^\/trees\/([A-Za-z0-9]{10})\/messages\/(\d+)$/,
    (state, [treeId, messageText]): OwnerMessageResponse => {
      const message = state.trees[treeId]?.messages.find(
        (item) => item.messageId === Number(messageText),
      )
      if (!message) throw new Error('목 메시지가 없습니다')
      return {
        messageId: message.messageId,
        nickname: message.nickname,
        content: message.content,
        shiny: message.shiny,
        character: characterView(message),
        ball: message.ball,
        createdAt: message.createdAt,
      }
    },
  ],
  [
    'POST',
    /^\/trees\/([A-Za-z0-9]{10})\/replies\/(\d+)\/open$/,
    (state, [_treeId, dexText]): ReplyView => {
      const dexNo = Number(dexText)
      const pokemon = pokemonView(dexNo)
      if (state.pendingReplies?.includes(dexNo)) {
        throw new ApiError(409, { code: 'REPLY_NOT_READY', message: '아직 답장을 쓰는 중이에요.' })
      }
      const openedAt = state.openedReplies?.[dexNo] ?? appNow().toISOString()
      saveMockState({ ...state, openedReplies: { ...state.openedReplies, [dexNo]: openedAt } })
      const nickname = findOwnedTree(state)?.ownerNickname ?? '친구'
      return {
        dexNo,
        pokemon,
        text:
          state.replyTexts?.[dexNo] ??
          `${nickname}, 편지 고마워! 메리 크리스마스, 그리고 새해 복 많이 받아. — ${pokemon.name}`,
        repliedAt: REVEAL_AT,
        openedAt,
      }
    },
  ],
  [
    'POST',
    /^\/pokemon-trees\/(\d+)\/letters$/,
    (state, [dexText], body): WritePublicLetterResponse => {
      if (appNow().getTime() >= LETTERS_CLOSE_AT) {
        throw new ApiError(403, { code: 'LETTERS_CLOSED', message: 'LETTERS_CLOSED' })
      }
      // 목은 한도·닉네임 에러를 내지 않는다 (요청은 성공한다는 약속). 에러 화면은 테스트에서 확인한다
      const dexNo = Number(dexText)
      const request = body as WritePublicLetterRequest
      const letters = publicLettersOf(state)
      const existing = letters.find(
        (letter) => isMine(letter, state) && letter.requestId === request.requestId,
      )
      const letter: MockPublicLetter = existing ?? {
        letterId: Math.max(0, ...letters.map((item) => item.letterId)) + 1,
        dexNo,
        nickname: findOwnedTree(state)?.ownerNickname ?? '나',
        content: request.content,
        ball: mockBalls.find((ball) => ball.ballId === request.ballId) ?? mockBalls[0],
        mine: true,
        author: state.provider ?? 'kakao',
        requestId: request.requestId,
        createdAt: appNow().toISOString(),
      }
      const next = { ...state, publicLetters: existing ? letters : [...letters, letter] }
      if (!existing) saveMockState(next)
      return { letter: publicDecoration(letter, next), me: quota(next, dexNo) }
    },
  ],
]

/** 목 사용자가 편지를 보낸 포켓몬마다 답장 하나 (공개 후, 명세 6장 replies). 시각은 공개 시각으로 둔다 */
function replyDecorations(state: MockState): ReplyDecoration[] {
  const dexNos = [
    ...new Set(
      publicLettersOf(state)
        .filter((l) => isMine(l, state))
        .map((l) => l.dexNo),
    ),
  ]
  return dexNos.map((dexNo) => ({
    dexNo,
    pokemon: pokemonView(dexNo),
    ball: mockBalls.find((ball) => ball.ballId === 4) ?? mockBalls[0],
    opened: state.openedReplies?.[dexNo] !== undefined,
    ready: !state.pendingReplies?.includes(dexNo),
    repliedAt: REVEAL_AT,
  }))
}

/**
 * 트리 옆 포켓몬: 트리 주인이 연 답장의 포켓몬, 연 순서대로 (POL-CMP-08).
 * 목에서 답장을 열 수 있는 사람은 지금 로그인한 사용자뿐이라 그 사용자의 트리에만 있다
 */
function companionsOf(state: MockState, isOwner: boolean): Companion[] {
  if (!isOwner) return []
  return Object.entries(state.openedReplies ?? {})
    .sort(([, a], [, b]) => Date.parse(a) - Date.parse(b))
    .map(([dexNo]) => ({ dexNo: Number(dexNo), pokemon: pokemonView(Number(dexNo)) }))
}

function uniteLettersOf(state: MockState): MockUniteLetter[] {
  return state.uniteLetters ?? mockUniteLetters
}

function uniteDecoration(letter: MockUniteLetter): UniteDecoration {
  return {
    letterId: letter.letterId,
    nickname: letter.nickname,
    uniteCharacter:
      mockUniteCharacters.find((item) => item.uniteCharacterId === letter.uniteCharacterId) ??
      mockUniteCharacters[0],
    createdAt: letter.createdAt,
  }
}

function publicLettersOf(state: MockState): MockPublicLetter[] {
  return state.publicLetters ?? mockPublicLetters
}

function lettersOf(state: MockState, dexNo: number): MockPublicLetter[] {
  return publicLettersOf(state).filter((letter) => letter.dexNo === dexNo)
}

const PUBLIC_LETTER_LIMIT = 3

/** 로그인한 목 사용자의 이번 3시간 구간 한도 (명세 6장 `me`, #174) */
function quota(state: MockState, dexNo: number): PublicLetterQuota {
  const window = letterWindow(appNow())
  const mineInWindow = publicLettersOf(state).filter(
    (letter) =>
      isMine(letter, state) &&
      Date.parse(letter.createdAt) >= window.start.getTime() &&
      Date.parse(letter.createdAt) < window.end.getTime(),
  )
  return {
    limit: PUBLIC_LETTER_LIMIT,
    sentInWindow: mineInWindow.length,
    sentToThisPokemonInWindow: mineInWindow.some((letter) => letter.dexNo === dexNo),
    windowEndsAt: window.end.toISOString(),
    replyReserved: lettersOf(state, dexNo).some((letter) => isMine(letter, state)),
    nicknameRequired: findOwnedTree(state) === undefined,
  }
}

// 기존 목 데이터에서 내 편지로 표시한 편지는 카카오 계정에 속한다. 나머지 샘플은 공개 편지다.
function authorOf(letter: MockPublicLetter) {
  return letter.author ?? (letter.mine ? 'kakao' : undefined)
}

function isMine(letter: MockPublicLetter, state: MockState) {
  return authorOf(letter) === state.provider
}

function publicDecoration(letter: MockPublicLetter, state: MockState) {
  const { letterId, nickname, ball, createdAt } = letter
  const author = authorOf(letter)
  const mine = isMine(letter, state)
  const locked = !mine && author !== undefined && state.pokemonLettersPrivate?.[author] !== false
  return { letterId, nickname, ball, createdAt, mine, locked }
}

/** 트리를 대표하는 기본 폼 (명세 6장 pokemon 객체) */
function pokemonView(dexNo: number): PokemonView {
  const character =
    mockCharacters.find((item) => item.dexNo === dexNo && item.form === 'base') ??
    mockCharacters.find((item) => item.dexNo === dexNo)
  if (!character) throw new Error(`목에 없는 도감 번호입니다: ${dexNo}`)
  return {
    dexNo,
    name: character.name,
    imageUrl: character.imageUrl,
    shinyImageUrl: character.shinyImageUrl,
  }
}

/** 목 모드에서 로그인 버튼을 누르면 OAuth 대신 이 함수가 로그인 상태를 만든다 */
export function mockLogin(provider: LoginProvider) {
  saveMockState({ ...loadMockState(), provider, loggedOut: false })
}

export async function handleMockRequest<T>(method: string, url: string, body: unknown): Promise<T> {
  const [path, search = ''] = url.split('?')
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
  for (const [routeMethod, pattern, handler] of routes) {
    const match = routeMethod === method ? pattern.exec(path) : null
    if (match) {
      const result = handler(loadMockState(), match.slice(1), body, new URLSearchParams(search))
      return structuredClone(result) as T
    }
  }
  throw new Error(`목 API에 없는 경로입니다: ${method} ${path}`)
}

function randomTreeId(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}

function shareUrl(treeId: string): string {
  return `${window.location.origin}/t/${treeId}`
}

function characterView({ characterId, shiny }: MockMessage): CharacterView {
  const character =
    mockCharacters.find((item) => item.characterId === characterId) ?? mockCharacters[0]
  return {
    characterId: character.characterId,
    name: character.name,
    imageUrl: shiny ? character.shinyImageUrl : character.imageUrl,
  }
}
