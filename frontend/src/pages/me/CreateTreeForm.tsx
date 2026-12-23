import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'

import { track } from '@/lib/analytics'
import { ApiError } from '@/api/client'
import { createTree, queryKeys } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder } from '@/components/common/pixel-border'
import { TextField } from '@/components/common/TextField'
import { PrivacyDialog } from '@/components/privacy/PrivacyDialog'
import { strings } from '@/config/strings'

/** 트리 주인 닉네임 최대 길이 (POL-TRE-02) */
const NICKNAME_MAX = 10

/**
 * 트리 주인 닉네임을 받아 트리를 만든다 (F-TRE-01, US-01, POL-TRE-02).
 * 로그인했는데 트리가 없으면 첫 로그인으로 보고, 개인정보 처리방침 확인을 받아야 만들 수 있다.
 * 1/31 이후라 서버가 거절하면 입력 칸 아래가 아니라 장면 대화상자로 알리도록 `onClosed`를 부른다
 */
export function CreateTreeForm({ onClosed }: { onClosed?: () => void }) {
  const queryClient = useQueryClient()
  const [nickname, setNickname] = useState('')
  // 확인 버튼으로 검사를 통과한 상태. 닉네임을 고치면 다시 확인받는다
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string>()
  const [privacyChecked, setPrivacyChecked] = useState(false)
  // 두 번 눌러도 POST /trees는 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const submitting = useRef(false)

  const mutation = useMutation({
    mutationFn: createTree,
    onSuccess: () => {
      track('tree_create')
      return queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
    onError: (cause) => {
      // 거절돼도 입력한 닉네임은 지우지 않아 바로 고칠 수 있게 한다 (US-01 E1)
      if (cause instanceof ApiError && cause.code === 'INAPPROPRIATE_NICKNAME') {
        setError(strings.me.inappropriateNickname)
        setConfirmed(false)
      } else if (cause instanceof ApiError && cause.code === 'TREE_CREATION_CLOSED') {
        onClosed?.()
      } else if (cause instanceof ApiError && cause.code === 'TREE_ALREADY_EXISTS') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me })
      } else {
        setError(strings.common.networkError)
      }
    },
    onSettled: () => {
      submitting.current = false
    },
  })

  // 여기서는 비어 있는지만 본다(길이는 입력 칸이 막는다). 욕설·사칭 검사는 만들 때 서버가 한다
  const confirmNickname = () => {
    if (nickname.trim() === '') {
      setError(strings.me.nicknameRequired)
      return
    }
    setError(undefined)
    setConfirmed(true)
    // 아래의 처리방침 확인과 만들기 버튼이 보이게 내린다
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    // 입력 칸에서 Enter를 누르면 확인 버튼과 같다
    if (!confirmed) return confirmNickname()
    if (submitting.current) return
    if (!privacyChecked) return
    submitting.current = true
    mutation.mutate(nickname.trim())
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <TextField
        label={strings.me.nicknameLabel}
        hideLabel
        placeholder={strings.me.createPlaceholder}
        value={nickname}
        onValueChange={(value) => {
          setNickname(value)
          setError(undefined)
          setConfirmed(false)
        }}
        maxLength={NICKNAME_MAX}
        error={error}
        autoComplete="off"
        action={
          <PixelButton
            type="button"
            border={pixelBorder.primary}
            className="w-auto shrink-0 px-4"
            disabled={nickname.trim() === ''}
            onClick={confirmNickname}
          >
            {strings.me.nicknameConfirm}
          </PixelButton>
        }
      />
      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={privacyChecked}
            onChange={(event) => {
              setPrivacyChecked(event.target.checked)
            }}
          />
          {strings.me.privacyCheck}
        </label>
        <PrivacyDialog
          trigger={
            <button type="button" className="shrink-0 text-muted-foreground underline">
              {strings.me.privacyView}
            </button>
          }
        />
      </div>
      <PixelActionButton
        type="submit"
        disabled={!confirmed || !privacyChecked}
        pending={mutation.isPending}
        pendingLabel={strings.me.creating}
      >
        {confirmed ? strings.me.createSubmitNamed(nickname.trim()) : strings.me.createSubmit}
      </PixelActionButton>
    </form>
  )
}
