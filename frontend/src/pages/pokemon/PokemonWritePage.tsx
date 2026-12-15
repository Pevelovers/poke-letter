import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from '@tanstack/react-router'
import { useRef, useState, type FormEvent } from 'react'

import { ApiError } from '@/api/client'
import { ballsQuery, meQuery, pokemonTreeQuery, queryKeys, writePublicLetter } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { TextAreaField } from '@/components/common/TextField'
import { PageLayout } from '@/components/layout/PageLayout'
import { spriteSize } from '@/config/assets'
import { RandomIconButton } from '@/components/message/RandomButton'
import { SelectionCard } from '@/components/message/SelectionCard'
import { strings } from '@/config/strings'
import { pickRandom } from '@/lib/random'
import { writeBlockedReason } from '@/lib/public-letter-quota'
import { QuotaNotice } from '@/components/pokemon/QuotaNotice'
import { setReturnTo } from '@/lib/return-to'
import { publicDraftKey, useDraft, useDraftStore } from '@/stores/messageDraft'

const CONTENT_MAX = 500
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
  const tree = useQuery(pokemonTreeQuery(dexNo, 0))
  const me = useQuery(meQuery)
  const { data: balls } = useQuery(ballsQuery)
  const ball = balls?.balls.find((item) => item.ballId === draft.ballId)

  const [contentError, setContentError] = useState<string>()
  const [formError, setFormError] = useState<string>()
  // 욕설로 한 번 거절된 내용. 고치지 않고 다시 누르면 막고, 고치면 마스킹을 허용해 보낸다 (POL-FLT-07)
  const [rejected, setRejected] = useState<string | null>(null)
  // 두 번 눌러도 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const sending = useRef(false)

  const returnHere = `/pokemon/${dexNo}/write`
  const goLogin = () => {
    setReturnTo(returnHere)
    void navigate({ to: '/login' })
  }
  const goNickname = () => {
    setReturnTo(returnHere)
    void navigate({ to: '/me' })
  }

  const mutation = useMutation({
    mutationFn: (variables: { requestId: string; allowMasking: boolean }) =>
      writePublicLetter(dexNo, {
        requestId: variables.requestId,
        content: draft.content,
        ballId: draft.ballId,
        allowMasking: variables.allowMasking,
      }),
    onSuccess: (result) => {
      const reservedBefore = tree.data?.me?.replyReserved ?? false
      clear(key)
      void queryClient.invalidateQueries({ queryKey: queryKeys.pokemonTrees })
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
      if (!(error instanceof ApiError)) {
        setFormError(strings.pokemonWrite.failed)
      } else if (error.status === 401) {
        goLogin()
      } else if (error.code === 'NICKNAME_REQUIRED') {
        goNickname()
      } else if (error.code === 'LETTER_LIMIT' || error.code === 'POKEMON_LETTER_LIMIT') {
        // 다른 기기에서 보냈을 수 있다. 한도를 다시 받아 이유와 다시 보낼 시각을 보여 준다
        void queryClient.invalidateQueries({ queryKey: queryKeys.pokemonTree(dexNo, 0) })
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

  if (tree.error instanceof ApiError && tree.error.status === 404) {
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
  const name = tree.data?.pokemon.name ?? ''

  const goBack = () => void navigate({ to: '/pokemon/$dexNo', params: { dexNo: String(dexNo) } })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (sending.current || blockedReason) return
    if (draft.content.trim() === '') {
      setContentError(strings.pokemonWrite.needContent)
      return
    }
    setContentError(undefined)
    // 거절된 내용을 고치지 않고 다시 누르면 서버에 보내지 않는다
    if (rejected !== null && rejected === draft.content) {
      setFormError(strings.pokemonWrite.inappropriate)
      return
    }
    setFormError(undefined)
    const requestId = draft.requestId ?? crypto.randomUUID()
    if (!draft.requestId) update(key, { requestId })
    sending.current = true
    mutation.mutate({ requestId, allowMasking: rejected !== null })
  }

  return (
    <PageLayout
      className="gap-5"
      actions={
        <>
          {tree.data?.me && (
            <>
              <QuotaNotice
                blockedReason={blockedReason}
                left={tree.data.me.limit - tree.data.me.sentInWindow}
                limit={tree.data.me.limit}
                replyReserved={tree.data.me.replyReserved ? name : null}
              />
              {formError && (
                <p role="alert" className="text-center text-sm text-destructive">
                  {formError}
                </p>
              )}
              <PixelActionButton
                type="submit"
                form={FORM_ID}
                disabled={blockedReason !== null}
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
        </>
      }
    >
      {/* 헤더에는 서비스 이름과 부제를 두므로 화면 제목은 읽기용으로만 둔다 */}
      {name && <h1 className="sr-only">{strings.pokemonWrite.title(name)}</h1>}
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !tree.data && (
        <p className="py-20 text-center">{strings.common.networkError}</p>
      )}
      {tree.data?.me && (
        <form
          id={FORM_ID}
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-2xl bg-background p-4 shadow-sm"
          noValidate
        >
          {me.data?.nickname && (
            <p className="text-sm text-muted-foreground">
              {strings.pokemonWrite.from(me.data.nickname)}
            </p>
          )}
          <TextAreaField
            label={strings.pokemonWrite.content}
            placeholder={strings.pokemonWrite.contentPlaceholder}
            value={draft.content}
            onValueChange={(content) => update(key, { content })}
            maxLength={CONTENT_MAX}
            error={contentError}
          />

          <SelectionCard
            link={(props) => (
              <Link to="/pokemon/$dexNo/write/ball" params={{ dexNo: String(dexNo) }} {...props} />
            )}
            label={strings.pokemonWrite.ball}
            value={ball?.name ?? ''}
            image={
              ball && (
                <PixelImage
                  src={ball.imageUrl}
                  alt=""
                  width={spriteSize.ball.width}
                  height={spriteSize.ball.height}
                  scale={2}
                />
              )
            }
            random={
              <RandomIconButton
                ariaLabel={strings.random.ballLabel}
                disabled={!balls}
                onClick={() => {
                  const picked = pickRandom(balls?.balls ?? [])
                  if (picked) update(key, { ballId: picked.ballId })
                }}
              />
            }
          />
        </form>
      )}
    </PageLayout>
  )
}
