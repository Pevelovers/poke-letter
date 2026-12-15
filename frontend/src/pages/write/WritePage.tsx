import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { ApiError } from '@/api/client'
import {
  ballsQuery,
  charactersQuery,
  createMessage,
  meQuery,
  queryKeys,
  treeQuery,
} from '@/api/queries'
import type { CreateMessageResponse } from '@/api/types'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { TextAreaField, TextField } from '@/components/common/TextField'
import { PageLayout } from '@/components/layout/PageLayout'
import {
  PokemonConfirmDialog,
  type PokemonCandidate,
} from '@/components/message/PokemonConfirmDialog'
import { SelectionSummary } from '@/components/message/SelectionSummary'
import { strings } from '@/config/strings'
import { pickRandom, rollShiny } from '@/lib/random'
import { useDraft, useDraftStore } from '@/stores/messageDraft'

const FORM_ID = 'write-form'
const NICKNAME_MAX = 10
const CONTENT_MAX = 500

interface WritePageProps {
  treeId: string
  onBack: () => void
  onSent: (result: CreateMessageResponse) => void
}

/**
 * `/t/:treeId/write` 메시지 작성 (F-MSG-01~04, US-03).
 * 입력은 기기에 자동 저장되고(POL-MSG-05) 전송에 성공했을 때만 지운다.
 */
export function WritePage({ treeId, onBack, onSent }: WritePageProps) {
  const queryClient = useQueryClient()
  const draft = useDraft(treeId)
  const update = useDraftStore((state) => state.update)
  const clear = useDraftStore((state) => state.clear)
  const { data: tree } = useQuery(treeQuery(treeId, 0))
  const { data: characters } = useQuery(charactersQuery)
  const { data: balls } = useQuery(ballsQuery)
  const { data: me } = useQuery(meQuery)
  // 랜덤으로 뽑은 포켓몬. 확인 창에서 "예"를 눌러야 고른 것이 된다 (POL-CHR-11)
  const [candidate, setCandidate] = useState<PokemonCandidate | null>(null)

  const [fieldErrors, setFieldErrors] = useState<{ nickname?: string; content?: string }>({})
  const [formError, setFormError] = useState<string>()
  // 욕설로 한 번 거절된 닉네임·내용. 새로고침하면 사라지는 메모리 값이다 (POL-FLT-07)
  const [rejected, setRejected] = useState<{ nickname: string; content: string } | null>(null)

  // 로그인한 사람은 닉네임 칸을 계정 닉네임으로 미리 채운다 (수정 가능, #257). 보이는 값이 보내는 값이다.
  // 쓰던 닉네임이 있으면 덮어쓰지 않고, 한 번 처리한 뒤에는 사용자가 지워도 다시 채우지 않는다
  const accountNickname = me?.nickname
  const nicknamePrefilled = draft.nicknamePrefilled
  const draftNickname = draft.nickname
  useEffect(() => {
    if (!accountNickname || nicknamePrefilled) return
    update(treeId, {
      nicknamePrefilled: true,
      ...(draftNickname === '' && { nickname: accountNickname }),
    })
  }, [accountNickname, nicknamePrefilled, draftNickname, treeId, update])

  // 두 번 눌러도 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const sending = useRef(false)

  const mutation = useMutation({
    mutationFn: ({
      requestId,
      characterId,
      allowMasking,
    }: {
      requestId: string
      characterId: number
      allowMasking: boolean
    }) =>
      createMessage(treeId, {
        requestId,
        nickname: draft.nickname.trim(),
        content: draft.content,
        characterId,
        shiny: draft.shiny,
        ballId: draft.ballId,
        allowMasking,
      }),
    onSuccess: (result) => {
      clear(treeId)
      void queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
      onSent(result)
    },
    // 실패하면 쓰던 내용은 그대로 남는다
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        setRejected({ nickname: draft.nickname, content: draft.content })
        setFormError(strings.write.inappropriate)
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(strings.write.tooManyRequests(error.retryAfterSeconds))
      } else if (error instanceof ApiError && error.code === 'TREE_FULL') {
        setFormError(strings.write.treeFull)
      } else {
        setFormError(strings.write.failed)
      }
    },
    onSettled: () => {
      sending.current = false
    },
  })

  const pokemonMissing = draft.characterId === null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (sending.current) return
    const errors = {
      nickname: draft.nickname.trim() === '' ? strings.write.needNickname : undefined,
      content: draft.content.trim() === '' ? strings.write.needContent : undefined,
    }
    setFieldErrors(errors)
    if (errors.nickname || errors.content || draft.characterId === null) return

    // 거절된 내용을 고치지 않고 다시 누르면 서버에 보내지 않고 막는다
    if (rejected && rejected.nickname === draft.nickname && rejected.content === draft.content) {
      setFormError(strings.write.inappropriate)
      return
    }
    setFormError(undefined)
    // 거절된 뒤 고친 내용은 마스킹해서라도 보낸다
    // 중복 저장 방지 번호는 쓰던 내용과 함께 보관하고, 실패 후 다시 보낼 때도 같은 번호를 쓴다.
    // 전송에 성공해 초안을 지울 때 함께 지워진다 (#81, POL-MSG-05)
    const requestId = draft.requestId ?? crypto.randomUUID()
    if (!draft.requestId) update(treeId, { requestId })
    sending.current = true
    mutation.mutate({ requestId, characterId: draft.characterId, allowMasking: rejected !== null })
  }

  return (
    <PageLayout
      className="gap-5"
      actions={
        <>
          {formError && (
            <p role="alert" className="text-center text-sm text-destructive">
              {formError}
            </p>
          )}
          {pokemonMissing && (
            <p className="text-center text-sm text-muted-foreground">{strings.write.needPokemon}</p>
          )}
          <PixelActionButton
            type="submit"
            form={FORM_ID}
            disabled={pokemonMissing}
            pending={mutation.isPending}
            pendingLabel={strings.write.sending}
          >
            {strings.write.send}
          </PixelActionButton>
          <PixelButton border={pixelBorder.dialog} fill={pixelFill} onClick={onBack}>
            {strings.common.back}
          </PixelButton>
          <p className="text-center text-xs text-muted-foreground">{strings.write.autosaved}</p>
        </>
      }
    >
      {/* 헤더에는 서비스 이름과 부제를 두므로 화면 제목은 읽기용으로만 둔다 */}
      <h1 className="sr-only">{strings.write.title}</h1>
      <div className="flex flex-col gap-4 rounded-2xl bg-background p-4 shadow-sm">
        {tree && (
          <p className="text-sm text-muted-foreground">
            {strings.write.to(strings.common.treeTitle(tree.ownerNickname))}
          </p>
        )}
        <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <TextField
            label={strings.write.nickname}
            placeholder={strings.write.nicknamePlaceholder}
            value={draft.nickname}
            onValueChange={(nickname) => update(treeId, { nickname })}
            maxLength={NICKNAME_MAX}
            error={fieldErrors.nickname}
            autoComplete="off"
          />
          <TextAreaField
            label={strings.write.content}
            placeholder={strings.write.contentPlaceholder}
            value={draft.content}
            onValueChange={(content) => update(treeId, { content })}
            maxLength={CONTENT_MAX}
            error={fieldErrors.content}
          />

          <SelectionSummary
            treeId={treeId}
            draft={draft}
            onRandomPokemon={() => {
              const character = pickRandom(characters?.characters ?? [])
              if (character) setCandidate({ character, shiny: rollShiny() })
            }}
            onRandomBall={() => {
              const ball = pickRandom(balls?.balls ?? [])
              if (ball) update(treeId, { ballId: ball.ballId })
            }}
          />
        </form>
      </div>
      <PokemonConfirmDialog
        candidate={candidate}
        onCancel={() => setCandidate(null)}
        onConfirm={({ character, shiny }) => {
          setCandidate(null)
          update(treeId, { characterId: character.characterId, shiny })
        }}
      />
    </PageLayout>
  )
}
