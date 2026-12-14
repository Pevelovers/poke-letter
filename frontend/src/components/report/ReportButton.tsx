import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Flag } from 'lucide-react'
import { useState } from 'react'

import { ApiError } from '@/api/client'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { strings } from '@/config/strings'
import { setReturnTo } from '@/lib/return-to'

interface ReportButtonProps {
  /** 신고 API 호출. 포켓몬 편지와 유나이트 편지가 각자 넘긴다 */
  report: () => Promise<void>
  loggedIn: boolean
  /** 비로그인일 때 로그인을 마치고 돌아올 화면 (POL-RPT-01) */
  returnTo: string
}

/**
 * 편지 신고 (F-RPT, US-16 E3). 공개 전에도 닉네임만 보고 신고할 수 있다.
 * 사유는 받지 않고, 같은 편지를 다시 신고해도 "신고했어요"를 보여 준다. 자기 편지도 신고할 수 있다.
 * 비로그인이면 로그인으로 안내하고 돌아온다
 */
export function ReportButton({ report, loggedIn, returnTo }: ReportButtonProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)

  const goLogin = () => {
    setReturnTo(returnTo)
    void navigate({ to: '/login' })
  }

  const mutation = useMutation({
    mutationFn: report,
    onSuccess: () => {
      setDone(true)
      setOpen(false)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) goLogin()
    },
  })

  const { report: text } = strings
  const error = mutation.error
  const errorText =
    error instanceof ApiError && error.status === 404
      ? text.notFound
      : error && !(error instanceof ApiError && error.status === 401)
        ? text.failed
        : null

  return (
    <div className="flex flex-col items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        onClick={() => {
          setDone(false)
          mutation.reset()
          if (loggedIn) setOpen(true)
          else goLogin()
        }}
      >
        <Flag aria-hidden />
        {text.open}
      </Button>
      {done && (
        <p role="status" className="text-sm text-muted-foreground">
          {text.done}
        </p>
      )}
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (mutation.isPending) return
          setOpen(next)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription>{text.description}</AlertDialogDescription>
          </AlertDialogHeader>
          {errorText && (
            <p role="alert" className="text-sm text-destructive">
              {errorText}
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
    </div>
  )
}
