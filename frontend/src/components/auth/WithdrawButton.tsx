import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { withdraw } from '@/api/queries'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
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
      clearLastLoginProvider()
      queryClient.clear()
      void navigate({ to: '/' })
    },
  })
  const { withdraw: text } = strings.me

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return
        setOpen(next)
        if (!next) mutation.reset()
      }}
    >
      <AlertDialogTrigger asChild>
        <button type="button" className="self-center text-xs text-muted-foreground underline">
          {text.open}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{text.title}</AlertDialogTitle>
          <AlertDialogDescription className="whitespace-pre-line">
            {text.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {mutation.isError && (
          <p role="alert" className="text-sm text-destructive">
            {text.failed}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>{text.cancel}</AlertDialogCancel>
          {/* AlertDialogAction은 누르면 창을 닫으므로, 결과를 기다리도록 일반 버튼을 쓴다 */}
          <Button
            variant="destructive"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? text.pending : text.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
