import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useRef, useState, type FormEvent } from 'react'

import { track } from '@/lib/analytics'
import { useTrackOnce } from '@/hooks/useTrackOnce'
import { ApiError } from '@/api/client'
import { queryKeys, uniteCharactersQuery, uniteTreeQuery, writeUniteLetter } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PixelImage } from '@/components/common/PixelImage'
import { TextField } from '@/components/common/TextField'
import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { LetterForm } from '@/components/message/LetterForm'
import { UnitePicker } from '@/components/picker/UnitePicker'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { strings } from '@/config/strings'
import { pickRandom } from '@/lib/random'
import { useNow } from '@/hooks/useNow'
import { useRandomInit } from '@/hooks/useRandomInit'
import { appNow } from '@/lib/dev-clock'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'
import { formatCooldown, markUniteSent, uniteCooldownLeftMs } from '@/lib/unite-cooldown'
import { useUniteDraftStore } from '@/stores/uniteDraft'

const NICKNAME_MAX = 10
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

  const [nicknameError, setNicknameError] = useState<string>()
  const [formError, setFormError] = useState<string>()
  const [picking, setPicking] = useState(false)
  // 욕설로 한 번 거절된 닉네임·내용. 고치면 마스킹을 허용해 보낸다 (POL-FLT-07)
  const [rejected, setRejected] = useState<{ nickname: string; content: string } | null>(null)
  // 두 번 눌러도 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const sending = useRef(false)

  useTrackOnce('letter_start', { target_type: 'unite' })
  useTrackOnce('error_view', { error_code: 'UNITE_COOLDOWN' }, cooldownLeft > 0)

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
      track('letter_send', {
        target_type: 'unite',
        pokemon_dex_no: character?.dexNo,
        pokemon_name: character?.name,
      })
      markUniteSent(appNow())
      clear()
      void queryClient.invalidateQueries({ queryKey: queryKeys.uniteTreeAll })
      void navigate({ to: '/unite-tree/sent', replace: true })
    },
    // 실패하면 쓰던 내용은 그대로 남는다
    onError: (error) => {
      track('letter_error', {
        target_type: 'unite',
        error_code: error instanceof ApiError ? error.code : 'NETWORK',
      })
      if (!(error instanceof ApiError)) {
        setFormError(strings.unite.failed)
      } else if (error.code === 'INAPPROPRIATE_NICKNAME') {
        // 운영자 사칭 단어는 가리지 않고 거절한다. 닉네임을 고치게 한다 (TD-30)
        setNicknameError(strings.unite.badNickname)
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

  // 주력 포켓몬은 비워 두지 않고 화면을 열 때 무작위로 채운다
  // 보내는 중과 보낸 뒤에는 채우지 않는다. 지운 초안이 다시 생기지 않게 한다
  const canPick = !mutation.isPending && !mutation.isSuccess
  useRandomInit(canPick ? characters?.characters : undefined, character, (picked) =>
    update({ uniteCharacterId: picked.uniteCharacterId }),
  )

  const closed = tree.data ? !tree.data.acceptingLetters : false

  // 모든 칸이 채워져야 보낼 수 있다. 공백만 있는 입력은 빈 것으로 본다
  const incomplete = draft.nickname.trim() === '' || draft.content.trim() === '' || !character

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (sending.current || closed || cooldownLeft > 0 || incomplete) return
    setNicknameError(undefined)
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
      characterId: character.uniteCharacterId,
    })
  }

  return (
    <PageLayout
      subtitle={strings.unite.headerSubtitle}
      className="gap-4"
      // 다른 작성 화면처럼 게임 장면(트리·대화상자)을 위에 두고, 작성 칸은 그 아래 배경 밖에 둔다
      sceneZoom
      sceneBottomInset={SCENE_DIALOG_INSET}
      scene={
        <div className="flex flex-col gap-3">
          <FittedTreeScene decorations={[]} now={now} />
          <TypingDialog as="p" className="relative z-40" text={strings.unite.description} />
        </div>
      }
    >
      {/* 헤더에는 서비스 이름과 부제를 두므로 화면 제목은 읽기용으로만 둔다 */}
      <h1 className="sr-only">{strings.unite.writeTitle}</h1>
      {closed ? (
        <p role="status" className="py-10 text-center text-muted-foreground">
          {strings.unite.closedShort}
        </p>
      ) : (
        <LetterForm
          id={FORM_ID}
          onSubmit={handleSubmit}
          sender={
            <TextField
              label={strings.unite.nickname}
              placeholder={strings.unite.nicknamePlaceholder}
              value={draft.nickname}
              onValueChange={(nickname) => {
                update({ nickname })
                setNicknameError(undefined)
              }}
              maxLength={NICKNAME_MAX}
              error={nicknameError}
              autoComplete="off"
            />
          }
          contentLabel={strings.unite.content}
          contentPlaceholder={strings.unite.contentPlaceholder}
          content={draft.content}
          onContentChange={(content) => update({ content })}
          picks={[
            {
              onToggle: () => setPicking((open) => !open),
              open: picking,
              panel: (
                <UnitePicker
                  selectedId={draft.uniteCharacterId}
                  onSelect={(picked) => {
                    update({ uniteCharacterId: picked.uniteCharacterId })
                    setPicking(false)
                  }}
                />
              ),
              label: strings.unite.pokemon,
              value: character?.name ?? strings.unite.choosePokemon,
              image: character && (
                <PixelImage
                  src={character.stampImageUrl}
                  alt=""
                  width={40}
                  height={40}
                  scale={1}
                  smooth
                  className="size-12 object-cover"
                />
              ),
              randomAriaLabel: strings.random.pokemonLabel,
              randomDisabled: !characters,
              onRandom: () => {
                const picked = pickRandom(characters?.characters ?? [])
                if (picked) update({ uniteCharacterId: picked.uniteCharacterId })
              },
            },
          ]}
        />
      )}
      <div className="flex flex-col gap-2">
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
              disabled={cooldownLeft > 0 || incomplete}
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
      </div>
    </PageLayout>
  )
}
