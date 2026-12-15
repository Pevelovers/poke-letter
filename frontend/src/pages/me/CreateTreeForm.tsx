import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'

import { ApiError } from '@/api/client'
import { createTree, queryKeys } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { TextField } from '@/components/common/TextField'
import { PrivacyDialog } from '@/components/privacy/PrivacyDialog'
import { strings } from '@/config/strings'

/** 트리 주인 닉네임 최대 길이 (POL-TRE-02) */
const NICKNAME_MAX = 10

/**
 * 트리 주인 닉네임을 받아 트리를 만든다 (F-TRE-01, US-01, POL-TRE-02).
 * 로그인했는데 트리가 없으면 첫 로그인으로 보고, 개인정보 처리방침 확인을 받아야 만들 수 있다
 */
export function CreateTreeForm() {
  const queryClient = useQueryClient()
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string>()
  const [privacyChecked, setPrivacyChecked] = useState(false)
  const [privacyError, setPrivacyError] = useState<string>()
  // 두 번 눌러도 POST /trees는 한 번만 보낸다. 상태 갱신을 기다리지 않는 동기 플래그다
  const submitting = useRef(false)

  const mutation = useMutation({
    mutationFn: createTree,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me }),
    onError: (cause) => {
      // 거절돼도 입력한 닉네임은 지우지 않아 바로 고칠 수 있게 한다 (US-01 E1)
      if (cause instanceof ApiError && cause.code === 'INAPPROPRIATE_NICKNAME') {
        setError(strings.me.inappropriateNickname)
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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (submitting.current) return
    const nicknameMissing = nickname.trim() === ''
    setError(nicknameMissing ? strings.me.nicknameRequired : undefined)
    setPrivacyError(privacyChecked ? undefined : strings.me.privacyRequired)
    if (nicknameMissing || !privacyChecked) return
    submitting.current = true
    mutation.mutate(nickname.trim())
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <TextField
        label={strings.me.createTitle}
        placeholder={strings.me.createPlaceholder}
        value={nickname}
        onValueChange={(value) => {
          setNickname(value)
          setError(undefined)
        }}
        maxLength={NICKNAME_MAX}
        error={error}
        autoComplete="off"
      />
      <p className="text-sm text-muted-foreground">{strings.me.createHint}</p>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={privacyChecked}
              onChange={(event) => {
                setPrivacyChecked(event.target.checked)
                setPrivacyError(undefined)
              }}
              aria-invalid={privacyError !== undefined}
              aria-describedby={privacyError ? 'privacy-error' : undefined}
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
        {privacyError && (
          <p id="privacy-error" role="alert" className="text-sm text-destructive">
            {privacyError}
          </p>
        )}
      </div>
      <PixelActionButton
        type="submit"
        pending={mutation.isPending}
        pendingLabel={strings.me.creating}
      >
        {strings.me.createSubmit}
      </PixelActionButton>
    </form>
  )
}
