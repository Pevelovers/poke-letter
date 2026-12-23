import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate } from '@tanstack/react-router'
import { useRef, useState, type FormEvent } from 'react'

import { track } from '@/lib/analytics'
import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ApiError } from '@/api/client'
import {
  ballsQuery,
  configQuery,
  meQuery,
  pokemonTreeQuery,
  queryKeys,
  reportPublicLetter,
  writePublicLetter,
} from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { PageLayout } from '@/components/layout/PageLayout'
import { LetterForm } from '@/components/message/LetterForm'
import { BallPicker } from '@/components/picker/BallPicker'
import { spriteSize } from '@/config/assets'
import { LockedLetterDialog } from '@/components/pokemon/LockedLetterDialog'
import { PokemonIdleDialog } from '@/components/pokemon/PokemonIdleDialog'
import { PublicLetterDialog } from '@/components/pokemon/PublicLetterDialog'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { appNow } from '@/lib/dev-clock'
import { LETTERS_CLOSE_AT } from '@/config/season'
import { strings } from '@/config/strings'
import { useRandomInit } from '@/hooks/useRandomInit'
import { useIdleLine } from '@/hooks/useIdleLine'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'
import { toPublicDecoration } from '@/lib/public-letter-decoration'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'
import { pickRandom } from '@/lib/random'
import { writeBlockedReason } from '@/lib/public-letter-quota'
import { QuotaNotice } from '@/components/pokemon/QuotaNotice'
import { setReturnTo } from '@/lib/return-to'
import { publicDraftKey, useDraft, useDraftStore } from '@/stores/messageDraft'

const FORM_ID = 'pokemon-write-form'

/**
 * `/pokemon/:dexNo/write` 포켓몬에게 편지 쓰기 (US-14, F-PUB-03·04).
 * 닉네임은 계정 닉네임, 포켓몬은 트리가 정하므로 내용과 볼만 받는다 (MR-01, 02).
 * 비로그인이면 로그인 → (처음이면 닉네임) → 이 화면으로 돌아온다.
 * 쓰던 내용과 중복 저장 방지 번호(requestId)는 기기에 자동 저장하고, 보내기에 성공했을 때만 지운다
 */
export function PokemonWritePage({ dexNo }: { dexNo: number }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const key = publicDraftKey(dexNo)
  const draft = useDraft(key)
  const update = useDraftStore((state) => state.update)
  const clear = useDraftStore((state) => state.clear)
  const [page, setPage] = useState(0)
  const [openLetter, setOpenLetter] = useState<{ letterId: number; nickname: string } | null>(null)
  const now = useNow(1000)
  const { line, nextLine } = useIdleLine()
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...pokemonTreeQuery(dexNo, page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)
  const me = useQuery(meQuery)
  const { data: balls } = useQuery(ballsQuery)
  const ball = balls?.balls.find((item) => item.ballId === draft.ballId)

  const [formError, setFormError] = useState<string>()
  const [pickingBall, setPickingBall] = useState(false)
  // 욕설로 한 번 거절된 내용. 고치지 않고 다시 누르면 막고, 고치면 마스킹을 허용해 보낸다 (POL-FLT-07)
  const [rejected, setRejected] = useState<string | null>(null)
  // 두 번 눌러도 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const sending = useRef(false)
  // 편지와 볼이 채워져야 보낼 수 있다. 공백만 있는 편지는 빈 것으로 본다
  const incomplete = draft.content.trim() === '' || !ball

  const returnHere = `/pokemon/${dexNo}/write`
  const goLogin = () => {
    setReturnTo(returnHere)
    void navigate({ to: '/login' })
  }
  const goNickname = () => {
    setReturnTo(returnHere)
    void navigate({ to: '/me' })
  }

  useTrackOnce('letter_start', { target_type: 'pokemon', pokemon_dex_no: dexNo })

  const mutation = useMutation({
    mutationFn: (variables: { requestId: string; ballId: number; allowMasking: boolean }) =>
      writePublicLetter(dexNo, {
        requestId: variables.requestId,
        content: draft.content,
        ballId: variables.ballId,
        allowMasking: variables.allowMasking,
      }),
    onSuccess: (result, sent) => {
      track('letter_send', {
        target_type: 'pokemon',
        pokemon_dex_no: dexNo,
        pokemon_name: tree.data?.pokemon.name,
        ball_id: sent.ballId,
      })
      const reservedBefore = tree.data?.me?.replyReserved ?? false
      clear(key)
      void queryClient.invalidateQueries({ queryKey: queryKeys.pokemonTrees })
      // 공개 후에 쓴 편지도 내 트리의 보낸 편지 탭에 바로 보이게 한다
      void queryClient.invalidateQueries({ queryKey: queryKeys.myPublicLettersAll })
      if (me.data?.tree) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(me.data.tree.treeId) })
      }
      void navigate({
        to: '/pokemon/$dexNo/sent',
        params: { dexNo: String(dexNo) },
        search: { nickname: result.letter.nickname, reserved: reservedBefore || undefined },
        // 뒤로 가기로 빈 쓰기 화면에 돌아가지 않게 한다
        replace: true,
      })
    },
    // 실패하면 쓰던 내용은 그대로 남는다
    onError: (error) => {
      track('letter_error', {
        target_type: 'pokemon',
        pokemon_dex_no: dexNo,
        error_code: error instanceof ApiError ? error.code : 'NETWORK',
      })
      if (!(error instanceof ApiError)) {
        setFormError(strings.pokemonWrite.failed)
      } else if (error.status === 401) {
        goLogin()
      } else if (error.code === 'NICKNAME_REQUIRED') {
        goNickname()
      } else if (error.code === 'LETTER_LIMIT' || error.code === 'POKEMON_LETTER_LIMIT') {
        // 다른 기기에서 보냈을 수 있다. 한도를 다시 받아 이유와 다시 보낼 시각을 보여 준다
        void queryClient.invalidateQueries({ queryKey: queryKeys.pokemonTree(dexNo, page) })
      } else if (error.code === 'LETTERS_CLOSED') {
        setFormError(strings.pokemonTree.lettersClosed)
      } else if (error.status === 422) {
        setRejected(draft.content)
        setFormError(strings.pokemonWrite.inappropriate)
      } else if (error.status === 429) {
        setFormError(strings.pokemonWrite.tooManyRequests(error.retryAfterSeconds))
      } else {
        setFormError(strings.pokemonWrite.failed)
      }
    },
    onSettled: () => {
      sending.current = false
    },
  })

  // 볼은 비워 두지 않고 화면을 열 때 무작위로 채운다
  // 보내는 중과 보낸 뒤에는 채우지 않는다. 지운 초안이 다시 생기지 않게 한다
  const canPick = !mutation.isPending && !mutation.isSuccess
  useRandomInit(canPick ? balls?.balls : undefined, ball, (picked) =>
    update(key, { ballId: picked.ballId }),
  )

  if (
    now.getTime() >= LETTERS_CLOSE_AT ||
    tree.data?.acceptingLetters === false ||
    (tree.error instanceof ApiError && tree.error.status === 404)
  ) {
    return <Navigate to="/pokemon/$dexNo" params={{ dexNo: String(dexNo) }} replace />
  }
  if (tree.data && !tree.data.me) {
    // 비로그인: 로그인하고 이 화면으로 돌아온다 (US-14)
    setReturnTo(returnHere)
    return <Navigate to="/login" replace />
  }
  if (tree.data?.me?.nicknameRequired) {
    // 닉네임이 없는 계정: 닉네임(트리 만들기)을 정하고 돌아온다 (POL-PUB-03)
    setReturnTo(returnHere)
    return <Navigate to="/me" replace />
  }

  const blockedReason = tree.data ? writeBlockedReason(tree.data) : null
  const data = tree.data
  const name = data?.pokemon.name ?? ''
  const decorations = data?.decorations.map(toPublicDecoration) ?? []

  const goBack = () => void navigate({ to: '/pokemon/$dexNo', params: { dexNo: String(dexNo) } })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (
      appNow().getTime() >= LETTERS_CLOSE_AT ||
      sending.current ||
      blockedReason ||
      incomplete ||
      !ball
    )
      return
    // 거절된 내용을 고치지 않고 다시 누르면 서버에 보내지 않는다
    if (rejected !== null && rejected === draft.content) {
      setFormError(strings.pokemonWrite.inappropriate)
      return
    }
    setFormError(undefined)
    const requestId = draft.requestId ?? crypto.randomUUID()
    if (!draft.requestId) update(key, { requestId })
    sending.current = true
    mutation.mutate({ requestId, ballId: ball.ballId, allowMasking: rejected !== null })
  }

  return (
    <PageLayout
      // 불러오는 동안에는 부제를 비워 둔다 (기본 부제가 잠깐 보였다 바뀌지 않게)
      subtitle={data ? strings.pokemonTree.headerSubtitle(name) : ''}
      className="gap-4"
      // 트리 보기 화면과 같은 장면(트리·걷는 포켓몬·대화상자)을 위에 두고, 작성 칸은 그 아래 배경 밖에 둔다
      sceneZoom
      sceneBottomInset={SCENE_DIALOG_INSET}
      scene={
        <div className="flex flex-col gap-3">
          <FittedTreeScene
            decorations={decorations}
            now={now}
            pager={data && { page: data.page, onPageChange: setPage }}
            walker={data && { imageUrl: data.pokemon.imageUrl, name, onPress: nextLine }}
            onDecorationClick={(decoration) =>
              setOpenLetter({ letterId: decoration.messageId, nickname: decoration.nickname })
            }
          />
          <PokemonIdleDialog name={data?.pokemon.name} line={line} />
        </div>
      }
    >
      {/* 헤더에는 서비스 이름과 부제를 두므로 화면 제목은 읽기용으로만 둔다 */}
      {name && <h1 className="sr-only">{strings.pokemonWrite.title(name)}</h1>}
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !tree.data && (
        <p className="py-20 text-center">{strings.common.networkError}</p>
      )}
      {tree.data?.me && (
        <LetterForm
          id={FORM_ID}
          onSubmit={handleSubmit}
          sender={
            me.data?.nickname && (
              <p className="text-sm text-muted-foreground">
                {strings.pokemonWrite.from(me.data.nickname)}
              </p>
            )
          }
          contentLabel={strings.pokemonWrite.content}
          contentPlaceholder={name ? strings.pokemonWrite.contentPlaceholder(name) : ''}
          content={draft.content}
          onContentChange={(content) => update(key, { content })}
          picks={[
            {
              onToggle: () => setPickingBall((open) => !open),
              open: pickingBall,
              panel: (
                <BallPicker
                  selectedId={draft.ballId}
                  onSelect={(picked) => {
                    update(key, { ballId: picked.ballId })
                    setPickingBall(false)
                  }}
                />
              ),
              label: strings.pokemonWrite.ball,
              value: ball?.name ?? '',
              image: ball && (
                <PixelImage
                  src={ball.imageUrl}
                  alt=""
                  width={spriteSize.ball.width}
                  height={spriteSize.ball.height}
                  scale={2}
                />
              ),
              randomAriaLabel: strings.random.ballLabel,
              randomDisabled: !balls,
              onRandom: () => {
                const picked = pickRandom(balls?.balls ?? [])
                if (picked) update(key, { ballId: picked.ballId })
              },
            },
          ]}
        />
      )}
      <div className="flex flex-col gap-2">
        {tree.data?.me && (
          <>
            <QuotaNotice
              blockedReason={blockedReason}
              left={tree.data.me.limit - tree.data.me.sentInWindow}
              limit={tree.data.me.limit}
            />
            {formError && (
              <p role="alert" className="text-center text-sm text-destructive">
                {formError}
              </p>
            )}
            <PixelActionButton
              type="submit"
              form={FORM_ID}
              disabled={blockedReason !== null || incomplete}
              pending={mutation.isPending}
              pendingLabel={strings.pokemonWrite.sending}
            >
              {strings.pokemonWrite.send}
            </PixelActionButton>
          </>
        )}
        <PixelButton border={pixelBorder.dialog} fill={pixelFill} onClick={goBack}>
          {strings.common.back}
        </PixelButton>
        {tree.data?.me && (
          <p className="text-center text-xs text-muted-foreground">
            {strings.pokemonWrite.autosaved}
          </p>
        )}
      </div>
      {data &&
        openLetter &&
        (data.revealed ? (
          <PublicLetterDialog
            pokemon={data.pokemon}
            dexNo={dexNo}
            letterId={openLetter.letterId}
            mine={data.decorations.find((letter) => letter.letterId === openLetter.letterId)?.mine}
            nickname={openLetter.nickname}
            locked={
              data.decorations.find((letter) => letter.letterId === openLetter.letterId)?.locked
            }
            returnTo={returnHere}
            loggedIn={data.me !== undefined}
            onClose={() => setOpenLetter(null)}
          />
        ) : (
          <LockedLetterDialog
            nickname={openLetter.nickname}
            report={() => reportPublicLetter(openLetter.letterId)}
            loggedIn={data.me !== undefined}
            returnTo={returnHere}
            onClose={() => setOpenLetter(null)}
          />
        ))}
    </PageLayout>
  )
}
