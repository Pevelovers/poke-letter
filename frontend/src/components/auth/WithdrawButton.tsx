import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { track } from '@/lib/analytics'
import { withdraw } from '@/api/queries'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { strings } from '@/config/strings'
import { clearLastLoginProvider } from '@/lib/last-login-provider'

/**
 * 탈퇴 신청 (F-ACC-05, US-10, POL-PRV-03). 실수로 누르지 않게 화면 맨 아래 작은 글자로 두고, 확인 창을 거친다.
 * 성공하면 화면의 로그인 정보와 이 브라우저의 최근 로그인 기록을 지우고 랜딩으로 간다.
 * 실패하면 확인 창에 안내만 보여 주고 아무것도 바꾸지 않는다
 */
export function WithdrawButton() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const mutation = useMutation({
    mutationFn: withdraw,
    onSuccess: () => {
      track('withdraw')
      clearLastLoginProvider()
      queryClient.clear()
      void navigate({ to: '/' })
    },
  })
  const { withdraw: text } = strings.me

  return (
    <>
      <button
        type="button"
        className="self-center text-xs text-muted-foreground underline"
        onClick={() => setOpen(true)}
      >
        {text.open}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => {
          setOpen(false)
          mutation.reset()
        }}
        header={
          <>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">
              {text.description}
            </AlertDialogDescription>
          </>
        }
        error={mutation.isError ? text.failed : null}
        cancelLabel={text.cancel}
        confirmLabel={text.confirm}
        onConfirm={() => mutation.mutate()}
        danger
        pending={mutation.isPending}
        pendingLabel={text.pending}
      />
    </>
  )
}
