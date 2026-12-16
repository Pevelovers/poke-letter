import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui'
import { useState } from 'react'

import { withdraw } from '@/api/queries'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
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

  // 탈퇴를 요청하는 중에는 닫지 않는다
  const changeOpen = (next: boolean) => {
    if (mutation.isPending) return
    setOpen(next)
    if (!next) mutation.reset()
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        <button type="button" className="self-center text-xs text-muted-foreground underline">
          {text.open}
        </button>
      </AlertDialogTrigger>
      {/* 작은 크기는 화면 폭과 상관없이 글자가 가운데 정렬된다 */}
      <AlertDialogContent size="sm" onOverlayClick={() => changeOpen(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{text.title}</AlertDialogTitle>
          <AlertDialogDescription className="whitespace-pre-line">
            {text.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {mutation.isError && (
          <p role="alert" className="text-center text-sm text-destructive">
            {text.failed}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <AlertDialogPrimitive.Cancel asChild>
            <PixelButton border={pixelBorder.dialog} fill={pixelFill} disabled={mutation.isPending}>
              {text.cancel}
            </PixelButton>
          </AlertDialogPrimitive.Cancel>
          {/* AlertDialogAction은 누르면 창을 닫으므로, 결과를 기다리도록 일반 버튼을 쓴다 */}
          <PixelActionButton
            type="button"
            border={pixelBorder.red}
            onClick={() => mutation.mutate()}
            pending={mutation.isPending}
            pendingLabel={text.pending}
          >
            {text.confirm}
          </PixelActionButton>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
