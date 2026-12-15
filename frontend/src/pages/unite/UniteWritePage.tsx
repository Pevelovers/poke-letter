import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useRef, useState, type FormEvent } from 'react'

import { ApiError } from '@/api/client'
import { queryKeys, uniteCharactersQuery, uniteTreeQuery, writeUniteLetter } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { TextAreaField, TextField } from '@/components/common/TextField'
import { PageLayout } from '@/components/layout/PageLayout'
import { RandomIconButton } from '@/components/message/RandomButton'
import { SelectionCard } from '@/components/message/SelectionCard'
import { strings } from '@/config/strings'
import { pickRandom } from '@/lib/random'
import { useNow } from '@/hooks/useNow'
import { appNow } from '@/lib/dev-clock'
import { formatCooldown, markUniteSent, uniteCooldownLeftMs } from '@/lib/unite-cooldown'
import { useUniteDraftStore } from '@/stores/uniteDraft'

const NICKNAME_MAX = 10
const CONTENT_MAX = 500
const FORM_ID = 'unite-write-form'

/**
 * `/unite-tree/write` 유나이트 작별 편지 쓰기 (US-17, F-UNI-04). 로그인 없이 닉네임 + 내용 + 주력 포켓몬(볼 없음).
 * 쓰던 내용과 중복 저장 방지 번호는 기기에 자동 저장하고 성공했을 때만 지운다.
 * 보낸 뒤 같은 브라우저에서 5분 기다린다 (POL-UNI-03)
 */
export function UniteWritePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const draft = useUniteDraftStore((state) => state.draft)
  const update = useUniteDraftStore((state) => state.update)
  const clear = useUniteDraftStore((state) => state.clear)
  const tree = useQuery(uniteTreeQuery(0))
  const { data: characters } = useQuery(uniteCharactersQuery)
  const character = characters?.characters.find(
    (item) => item.uniteCharacterId === draft.uniteCharacterId,
  )
  // 대기 시간이 있을 때만 1초마다 갱신한다
  const now = useNow(1000)
  const cooldownLeft = uniteCooldownLeftMs(now)

  const [fieldErrors, setFieldErrors] = useState<{ nickname?: string; content?: string }>({})
  const [formError, setFormError] = useState<string>()
  // 욕설로 한 번 거절된 닉네임·내용. 고치면 마스킹을 허용해 보낸다 (POL-FLT-07)
  const [rejected, setRejected] = useState<{ nickname: string; content: string } | null>(null)
  // 두 번 눌러도 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const sending = useRef(false)

  const mutation = useMutation({
    mutationFn: (variables: { requestId: string; allowMasking: boolean; characterId: number }) =>
      writeUniteLetter({
        requestId: variables.requestId,
        nickname: draft.nickname.trim(),
        content: draft.content,
        uniteCharacterId: variables.characterId,
        allowMasking: variables.allowMasking,
      }),
    onSuccess: () => {
      markUniteSent(appNow())
      clear()
      void queryClient.invalidateQueries({ queryKey: queryKeys.uniteTreeAll })
      void navigate({ to: '/unite-tree/sent', replace: true })
    },
    // 실패하면 쓰던 내용은 그대로 남는다
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        setFormError(strings.unite.failed)
      } else if (error.code === 'INAPPROPRIATE_NICKNAME') {
        // 운영자 사칭 단어는 가리지 않고 거절한다. 닉네임을 고치게 한다 (TD-30)
        setFieldErrors({ nickname: strings.unite.badNickname })
      } else if (error.code === 'LETTERS_CLOSED') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.uniteTreeAll })
      } else if (error.code === 'UNITE_CHARACTER_NOT_FOUND') {
        update({ uniteCharacterId: null })
        setFormError(strings.unite.pokemonGone)
      } else if (error.status === 422) {
        setRejected({ nickname: draft.nickname, content: draft.content })
        setFormError(strings.unite.inappropriate)
      } else if (error.status === 429) {
        setFormError(strings.unite.tooManyRequests(error.retryAfterSeconds))
      } else {
        setFormError(strings.unite.failed)
      }
    },
    onSettled: () => {
      sending.current = false
    },
  })

  const closed = tree.data ? !tree.data.acceptingLetters : false

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (sending.current || closed || cooldownLeft > 0) return
    const errors = {
      nickname: draft.nickname.trim() === '' ? strings.unite.needNickname : undefined,
      content: draft.content.trim() === '' ? strings.unite.needContent : undefined,
    }
    setFieldErrors(errors)
    if (errors.nickname || errors.content) return
    if (draft.uniteCharacterId === null) {
      setFormError(strings.unite.needPokemon)
      return
    }
    // 거절된 내용을 고치지 않고 다시 누르면 서버에 보내지 않는다
    if (rejected && rejected.nickname === draft.nickname && rejected.content === draft.content) {
      setFormError(strings.unite.inappropriate)
      return
    }
    setFormError(undefined)
    const requestId = draft.requestId ?? crypto.randomUUID()
    if (!draft.requestId) update({ requestId })
    sending.current = true
    mutation.mutate({
      requestId,
      allowMasking: rejected !== null,
      characterId: draft.uniteCharacterId,
    })
  }

  return (
    <PageLayout
      className="gap-5"
      actions={
        <>
          {!closed && (
            <>
              {cooldownLeft > 0 && (
                <p role="status" className="text-center text-sm font-medium text-destructive">
                  {strings.unite.cooldown(formatCooldown(cooldownLeft))}
                </p>
              )}
              {formError && (
                <p role="alert" className="text-center text-sm text-destructive">
                  {formError}
                </p>
              )}
              <PixelActionButton
                type="submit"
                form={FORM_ID}
                disabled={cooldownLeft > 0}
                pending={mutation.isPending}
                pendingLabel={strings.unite.sending}
              >
                {strings.unite.send}
              </PixelActionButton>
            </>
          )}
          <PixelButton
            border={pixelBorder.dialog}
            fill={pixelFill}
            onClick={() => void navigate({ to: '/unite-tree' })}
          >
            {strings.common.back}
          </PixelButton>
          {!closed && (
            <p className="text-center text-xs text-muted-foreground">{strings.unite.autosaved}</p>
          )}
        </>
      }
    >
      {/* 헤더에는 서비스 이름과 부제를 두므로 화면 제목은 읽기용으로만 둔다 */}
      <h1 className="sr-only">{strings.unite.writeTitle}</h1>
      {closed ? (
        <p role="status" className="py-10 text-center text-muted-foreground">
          {strings.unite.closedShort}
        </p>
      ) : (
        <form
          id={FORM_ID}
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-2xl bg-background p-4 shadow-sm"
          noValidate
        >
          <TextField
            label={strings.unite.nickname}
            placeholder={strings.unite.nicknamePlaceholder}
            value={draft.nickname}
            onValueChange={(nickname) => {
              update({ nickname })
              setFieldErrors((prev) => ({ ...prev, nickname: undefined }))
            }}
            maxLength={NICKNAME_MAX}
            error={fieldErrors.nickname}
            autoComplete="off"
          />
          <TextAreaField
            label={strings.unite.content}
            placeholder={strings.unite.contentPlaceholder}
            value={draft.content}
            onValueChange={(content) => update({ content })}
            maxLength={CONTENT_MAX}
            error={fieldErrors.content}
          />

          <SelectionCard
            link={(props) => <Link to="/unite-tree/write/pokemon" {...props} />}
            label={strings.unite.pokemon}
            value={character?.name ?? strings.unite.choosePokemon}
            image={
              character && (
                <PixelImage
                  src={character.stampImageUrl}
                  alt=""
                  width={40}
                  height={40}
                  scale={1}
                  smooth
                  className="size-12 object-cover"
                />
              )
            }
            random={
              <RandomIconButton
                ariaLabel={strings.random.pokemonLabel}
                disabled={!characters}
                onClick={() => {
                  const picked = pickRandom(characters?.characters ?? [])
                  if (picked) update({ uniteCharacterId: picked.uniteCharacterId })
                }}
              />
            }
          />
        </form>
      )}
    </PageLayout>
  )
}
