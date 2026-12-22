import { Download, ImageDown, RotateCw, Share2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { ContentDialog } from '@/components/common/ContentDialog'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { strings } from '@/config/strings'
import { letterFileName, letterPng, type LetterImage } from '@/lib/letter-image'

const copy = strings.letterSave

/** 카카오톡·네이버·인스타그램 같은 앱 안의 브라우저. 파일 내려받기를 막는 경우가 많다 */
const IN_APP_BROWSER = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i

/**
 * 편지 창 아래의 "이미지로 저장" 버튼 (#151). 누르면 편지를 PNG로 그려 미리보기 창을 연다.
 * `children`(신고·삭제 버튼 등)은 같은 줄에 그대로 둔다
 */
export function LetterSave({ letter, children }: { letter: LetterImage; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <ImageDown aria-hidden />
        {copy.open}
      </Button>
      {children}
      {open && <LetterImageDialog letter={letter} onClose={() => setOpen(false)} />}
    </div>
  )
}

type State =
  { status: 'making' } | { status: 'failed' } | { status: 'ready'; url: string; file: File }

/**
 * 편지 이미지 미리보기. 모바일에서 저장하는 길을 셋 둔다:
 * 기기 공유(iOS·Android에서 "이미지 저장"), 파일 내려받기, 이미지 길게 눌러 저장.
 * 앱 안 브라우저처럼 내려받기가 막혀도 길게 눌러 저장할 수 있게 안내한다
 */
function LetterImageDialog({ letter, onClose }: { letter: LetterImage; onClose: () => void }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State>({ status: 'making' })
  const [shareFailed, setShareFailed] = useState(false)
  const { kind, title, subtitle, content, date, imageUrl } = letter

  useEffect(() => {
    let closed = false
    let url: string | undefined
    void letterPng({ kind, title, subtitle, content, date, imageUrl })
      .then((blob) => {
        if (closed) return
        const file = new File([blob], letterFileName({ kind, date }), { type: 'image/png' })
        url = URL.createObjectURL(file)
        setState({ status: 'ready', url, file })
      })
      .catch(() => {
        if (!closed) setState({ status: 'failed' })
      })
    return () => {
      closed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [kind, title, subtitle, content, date, imageUrl, attempt])

  const retry = () => {
    setState({ status: 'making' })
    setAttempt((count) => count + 1)
  }

  const canShare =
    state.status === 'ready' &&
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [state.file] }) === true

  async function share() {
    if (state.status !== 'ready') return
    setShareFailed(false)
    try {
      await navigator.share({ files: [state.file], title })
    } catch (error) {
      // 사용자가 공유 창을 닫은 것은 실패가 아니다
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShareFailed(true)
    }
  }

  const inApp = IN_APP_BROWSER.test(navigator.userAgent)
  const status =
    state.status === 'making'
      ? copy.making
      : state.status === 'failed'
        ? copy.failed
        : shareFailed
          ? copy.shareFailed
          : inApp
            ? copy.inApp
            : copy.hint

  return (
    <ContentDialog onClose={onClose} className="items-center text-center">
      <DialogHeader>
        <DialogTitle className="text-lg">{copy.title}</DialogTitle>
        <DialogDescription
          role={state.status === 'failed' || shareFailed ? 'alert' : 'status'}
          className={
            state.status === 'failed' || shareFailed ? 'text-destructive' : 'text-muted-foreground'
          }
        >
          {status}
        </DialogDescription>
      </DialogHeader>
      {state.status === 'making' && (
        <div aria-hidden className="h-40 w-full max-w-72 animate-pulse rounded-md bg-muted" />
      )}
      {state.status === 'failed' && (
        <Button type="button" onClick={retry}>
          <RotateCw aria-hidden />
          {copy.retry}
        </Button>
      )}
      {state.status === 'ready' && (
        <>
          <div className="min-h-0 w-full overflow-y-auto">
            {/* 길게 눌러 저장할 수 있게 그림 메뉴를 막지 않는다 */}
            <img
              src={state.url}
              alt={copy.imageAlt(title)}
              className="mx-auto w-full max-w-80 [-webkit-touch-callout:default]"
            />
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-2">
            {canShare && (
              <Button type="button" onClick={share}>
                <Share2 aria-hidden />
                {copy.share}
              </Button>
            )}
            <Button asChild variant={canShare ? 'outline' : 'default'}>
              <a href={state.url} download={state.file.name}>
                <Download aria-hidden />
                {copy.download}
              </a>
            </Button>
          </div>
        </>
      )}
    </ContentDialog>
  )
}
