import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'

import { ApiError } from '@/api/client'
import { createTree, queryKeys } from '@/api/queries'
import { ActionButton } from '@/components/common/ActionButton'
import { TextField } from '@/components/common/TextField'
import { strings } from '@/config/strings'

/** 트리 주인 닉네임 최대 길이 (POL-TRE-02) */
const NICKNAME_MAX = 10

/** 트리 주인 닉네임을 받아 트리를 만든다 (F-TRE-01, US-01, POL-TRE-02) */
export function CreateTreeForm() {
  const queryClient = useQueryClient()
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string>()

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
  })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (nickname.trim() === '') {
      setError(strings.me.nicknameRequired)
      return
    }
    setError(undefined)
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
      <ActionButton type="submit" pending={mutation.isPending} pendingLabel={strings.me.creating}>
        {strings.me.createSubmit}
      </ActionButton>
    </form>
  )
}
