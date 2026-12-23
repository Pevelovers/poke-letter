import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate } from '@tanstack/react-router'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { track } from '@/lib/analytics'
import { useTrackOnce } from '@/hooks/useTrackOnce'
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
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { TextField } from '@/components/common/TextField'
import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { BallPicker } from '@/components/picker/BallPicker'
import { PokemonPicker } from '@/components/picker/PokemonPicker'
import {
  PokemonConfirmDialog,
  type PokemonCandidate,
} from '@/components/message/PokemonConfirmDialog'
import { LetterForm } from '@/components/message/LetterForm'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { spriteSize } from '@/config/assets'
import { LETTERS_CLOSE_AT } from '@/config/season'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { useRandomInit } from '@/hooks/useRandomInit'
import { pickRandom, rollShiny } from '@/lib/random'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'
import { useDraft, useDraftStore } from '@/stores/messageDraft'

const FORM_ID = 'write-form'
const NICKNAME_MAX = 10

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
  const now = useNow()
  // 랜덤으로 뽑은 포켓몬. 확인 창에서 "예"를 눌러야 고른 것이 된다 (POL-CHR-11)
  const [candidate, setCandidate] = useState<PokemonCandidate | null>(null)

  const [formError, setFormError] = useState<string>()
  // 펼쳐 둔 선택기. 한 번에 하나만 펼친다
  const [picker, setPicker] = useState<'pokemon' | 'ball' | null>(null)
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

  useTrackOnce('letter_start', { target_type: 'friend' })

  // 두 번 눌러도 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const sending = useRef(false)

  const mutation = useMutation({
    mutationFn: ({
      requestId,
      characterId,
      ballId,
      allowMasking,
    }: {
      requestId: string
      characterId: number
      ballId: number
      allowMasking: boolean
    }) =>
      createMessage(treeId, {
        requestId,
        nickname: draft.nickname.trim(),
        content: draft.content,
        characterId,
        shiny: draft.shiny,
        ballId,
        allowMasking,
      }),
    onSuccess: (result, sent) => {
      track('letter_send', {
        target_type: 'friend',
        pokemon_dex_no: Math.floor(sent.characterId / 100),
        ball_id: sent.ballId,
      })
      clear(treeId)
      void queryClient.invalidateQueries({ queryKey: queryKeys.treeAll(treeId) })
      onSent(result)
    },
    // 실패하면 쓰던 내용은 그대로 남는다
    onError: (error) => {
      track('letter_error', {
        target_type: 'friend',
        error_code: error instanceof ApiError ? error.code : 'NETWORK',
      })
      if (error instanceof ApiError && error.status === 422) {
        setRejected({ nickname: draft.nickname, content: draft.content })
        setFormError(strings.write.inappropriate)
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(strings.write.tooManyRequests(error.retryAfterSeconds))
      } else if (error instanceof ApiError && error.code === 'TREE_FULL') {
        setFormError(strings.write.treeFull)
      } else if (error instanceof ApiError && error.code === 'LETTERS_CLOSED') {
        setFormError(strings.write.lettersClosed)
      } else {
        setFormError(strings.write.failed)
      }
    },
    onSettled: () => {
      sending.current = false
    },
  })

  // 포켓몬과 볼은 비워 두지 않고 화면을 열 때 무작위로 채운다
  const character = characters?.characters.find((item) => item.characterId === draft.characterId)
  const ball = balls?.balls.find((item) => item.ballId === draft.ballId)
  // 보내는 중과 보낸 뒤에는 채우지 않는다. 지운 초안이 다시 생기지 않게 한다
  const canPick = !mutation.isPending && !mutation.isSuccess
  useRandomInit(canPick ? characters?.characters : undefined, character, (picked) => {
    const shiny = rollShiny()
    if (shiny) {
      track('shiny_win', {
        pokemon_dex_no: picked.dexNo,
        pokemon_name: picked.name,
        source: 'auto',
      })
    }
    update(treeId, { characterId: picked.characterId, shiny })
  })
  useRandomInit(canPick ? balls?.balls : undefined, ball, (picked) =>
    update(treeId, { ballId: picked.ballId }),
  )

  // 1/31 이후에는 작성 화면에 들어오지 못하게 트리로 돌려보낸다 (포켓몬 편지와 같다, F-OPS-10).
  // 쓰던 내용은 기기에 그대로 남는다
  if (now.getTime() >= LETTERS_CLOSE_AT || tree?.acceptingLetters === false) {
    return <Navigate to="/t/$treeId" params={{ treeId }} replace />
  }

  // 모든 칸이 채워져야 보낼 수 있다. 공백만 있는 입력은 빈 것으로 본다
  const incomplete =
    draft.nickname.trim() === '' || draft.content.trim() === '' || !character || !ball

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (sending.current || incomplete) return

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
    mutation.mutate({
      requestId,
      characterId: character.characterId,
      ballId: ball.ballId,
      allowMasking: rejected !== null,
    })
  }

  return (
    <PageLayout
      className="gap-4"
      subtitle={tree ? strings.common.treeSubtitle(tree.ownerNickname) : ''}
      // 다른 작성 화면처럼 게임 장면(트리·대화상자)을 위에 두고, 작성 칸은 그 아래 배경 밖에 둔다
      sceneZoom
      sceneBottomInset={SCENE_DIALOG_INSET}
      scene={
        <div className="flex flex-col gap-3">
          <FittedTreeScene decorations={tree?.decorations ?? []} now={now} />
          <TypingDialog
            as="p"
            className="relative z-40"
            text={tree ? strings.write.to(strings.common.treeTitle(tree.ownerNickname)) : ''}
          />
        </div>
      }
    >
      {/* 헤더에는 서비스 이름과 부제를 두므로 화면 제목은 읽기용으로만 둔다 */}
      <h1 className="sr-only">{strings.write.title}</h1>
      <LetterForm
        id={FORM_ID}
        onSubmit={handleSubmit}
        sender={
          <TextField
            label={strings.write.nickname}
            placeholder={strings.write.nicknamePlaceholder}
            value={draft.nickname}
            onValueChange={(nickname) => update(treeId, { nickname })}
            maxLength={NICKNAME_MAX}
            autoComplete="off"
          />
        }
        contentLabel={strings.write.content}
        contentPlaceholder={tree ? strings.write.contentPlaceholder(tree.ownerNickname) : ''}
        content={draft.content}
        onContentChange={(content) => update(treeId, { content })}
        picks={[
          {
            onToggle: () => setPicker((open) => (open === 'pokemon' ? null : 'pokemon')),
            open: picker === 'pokemon',
            panel: (
              <PokemonPicker
                selectedId={draft.characterId}
                onSelect={(picked, shiny) => {
                  update(treeId, { characterId: picked.characterId, shiny })
                  setPicker(null)
                }}
              />
            ),
            label: strings.write.pokemon,
            value: character
              ? draft.shiny
                ? strings.picker.shinyName(character.name)
                : character.name
              : strings.write.choosePokemon,
            image: character && (
              <Sparkle spriteSrc={character.shinyImageUrl} active={draft.shiny}>
                <PixelImage
                  src={draft.shiny ? character.shinyImageUrl : character.imageUrl}
                  alt=""
                  width={spriteSize.pokemon.width}
                  height={spriteSize.pokemon.height}
                  scale={1}
                  className="-my-4"
                />
              </Sparkle>
            ),
            randomAriaLabel: strings.random.pokemonLabel,
            randomDisabled: !characters,
            onRandom: () => {
              const picked = pickRandom(characters?.characters ?? [])
              if (picked) setCandidate({ character: picked, shiny: rollShiny() })
            },
          },
          {
            onToggle: () => setPicker((open) => (open === 'ball' ? null : 'ball')),
            open: picker === 'ball',
            panel: (
              <BallPicker
                selectedId={draft.ballId}
                onSelect={(picked) => {
                  update(treeId, { ballId: picked.ballId })
                  setPicker(null)
                }}
              />
            ),
            label: strings.write.ball,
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
              if (picked) update(treeId, { ballId: picked.ballId })
            },
          },
        ]}
      />
      <div className="flex flex-col gap-2">
        {formError && (
          <p role="alert" className="text-center text-sm text-destructive">
            {formError}
          </p>
        )}
        <PixelActionButton
          type="submit"
          form={FORM_ID}
          disabled={incomplete}
          pending={mutation.isPending}
          pendingLabel={strings.write.sending}
        >
          {strings.write.send}
        </PixelActionButton>
        <PixelButton border={pixelBorder.dialog} fill={pixelFill} onClick={onBack}>
          {strings.common.back}
        </PixelButton>
        <p className="text-center text-xs text-muted-foreground">{strings.write.autosaved}</p>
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
