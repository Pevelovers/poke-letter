import { Download, ImageDown, RotateCw } from 'lucide-react'
import { useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { LetterSlot } from './letter-slot'
import { PixelButton } from './PixelButton'
import { pixelBorder } from './pixel-border'

import { ContentDialog } from '@/components/common/ContentDialog'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { strings } from '@/config/strings'
import { isMobileDevice } from '@/lib/device'
import { letterFileName, letterPng, SpriteLoadError, type LetterImage } from '@/lib/letter-image'

const copy = strings.letterSave

/** 카카오톡·네이버·인스타그램 같은 앱 안의 브라우저. 파일 내려받기를 막는 경우가 많다 */
const IN_APP_BROWSER = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i

/** 저장할 수 있는 편지에만 하단 버튼을 표시한다. */
export function LetterSave({ letter, children }: { letter: LetterImage; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const { actions } = useContext(LetterSlot)
  if (!actions) return null
  return (
    <>
      {createPortal(
        <div className="flex items-center gap-2">
          <PixelButton
            type="button"
            border={pixelBorder.green}
            className="flex-1 gap-1"
            onClick={() => setOpen(true)}
          >
            <ImageDown size={18} aria-hidden />
            {copy.open}
          </PixelButton>
          {children}
        </div>,
        actions,
      )}
      {open && <LetterImageDialog letter={letter} onClose={() => setOpen(false)} />}
    </>
  )
}

type State =
  | { status: 'making' }
  | { status: 'failed' | 'spriteFailed' }
  | { status: 'ready'; url: string; file: File }

/**
 * 편지 이미지 미리보기. "이미지 내려받기"는 기기마다 다르게 저장한다:
 * - 모바일: 기기 공유창을 연다 (iOS "이미지 저장", Android "사진에 저장" 등). 파일 공유를 못 하는 브라우저
 *   (카카오톡 같은 앱 안 브라우저, HTTPS가 아닌 주소)와 공유가 실패한 뒤에는 파일 내려받기로 바꾼다
 * - PC: 파일로 내려받는다. PC 브라우저가 공유를 지원해도 공유창을 열지 않는다
 * 어디서든 미리보기 이미지를 길게 눌러(오른쪽 클릭) 저장할 수도 있다
 */
function LetterImageDialog({ letter, onClose }: { letter: LetterImage; onClose: () => void }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State>({ status: 'making' })
  const [shareFailed, setShareFailed] = useState(false)
  const [omitSprite, setOmitSprite] = useState(false)
  const { id, kind, title, subtitle, content, date, imageUrl } = letter

  useEffect(() => {
    let closed = false
    let url: string | undefined
    void letterPng({
      id,
      kind,
      title,
      subtitle,
      content,
      date,
      imageUrl: omitSprite ? undefined : imageUrl,
    })
      .then((blob) => {
        if (closed) return
        const file = new File([blob], letterFileName({ id, kind, date }), { type: 'image/png' })
        url = URL.createObjectURL(file)
        setState({ status: 'ready', url, file })
      })
      .catch((error) => {
        if (!closed)
          setState({ status: error instanceof SpriteLoadError ? 'spriteFailed' : 'failed' })
      })
    return () => {
      closed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, omitSprite, kind, title, subtitle, content, date, imageUrl, attempt])

  const retry = () => {
    setState({ status: 'making' })
    setAttempt((count) => count + 1)
  }

  const canShare =
    !shareFailed &&
    state.status === 'ready' &&
    isMobileDevice() &&
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [state.file] }) === true

  async function share() {
    if (state.status !== 'ready') return
    setShareFailed(false)
    try {
      await navigator.share({ files: [state.file] })
    } catch (error) {
      // 사용자가 공유 창을 닫은 것은 실패가 아니다
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShareFailed(true)
    }
  }

  const inApp = IN_APP_BROWSER.test(navigator.userAgent)
  const failed = state.status === 'failed' || state.status === 'spriteFailed'
  const status =
    state.status === 'making'
      ? copy.making
      : state.status === 'spriteFailed'
        ? copy.spriteFailed
        : state.status === 'failed'
          ? copy.failed
          : shareFailed
            ? copy.shareFailed
            : canShare
              ? copy.nativeHint
              : inApp
                ? copy.inApp
                : copy.hint

  return (
    <ContentDialog onClose={onClose} className="items-center text-center">
      <DialogHeader>
        <DialogTitle className="text-lg">{copy.title}</DialogTitle>
        <DialogDescription
          role={failed || shareFailed ? 'alert' : 'status'}
          className={failed || shareFailed ? 'text-destructive' : 'text-muted-foreground'}
        >
          {status}
        </DialogDescription>
      </DialogHeader>
      {state.status === 'making' && (
        <div aria-hidden className="h-40 w-full max-w-72 animate-pulse rounded-md bg-muted" />
      )}
      {state.status === 'spriteFailed' && (
        <Button
          variant="outline"
          onClick={() => {
            setOmitSprite(true)
            retry()
          }}
        >
          {copy.omitSprite}
        </Button>
      )}
      {failed && (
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
          <div className="w-full max-w-80 shrink-0">
            {canShare ? (
              <PixelButton
                type="button"
                border={pixelBorder.primary}
                className="gap-2"
                onClick={share}
              >
                <Download size={18} aria-hidden />
                {copy.download}
              </PixelButton>
            ) : (
              <PixelButton asChild border={pixelBorder.primary} className="gap-2">
                <a href={state.url} download={state.file.name}>
                  <Download size={18} aria-hidden />
                  {copy.download}
                </a>
              </PixelButton>
            )}
          </div>
        </>
      )}
    </ContentDialog>
  )
}
