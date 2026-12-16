import { Share2 } from 'lucide-react'
import { useState } from 'react'

import { track } from '@/lib/analytics'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { strings } from '@/config/strings'
import { copyText } from '@/lib/clipboard'

interface ShareButtonProps {
  /** 공유할 화면 주소 (`/t/abc`) */
  path: string
  /** 공유 시트에 넘기는 제목 */
  title: string
  targetType: 'friend' | 'pokemon' | 'unite'
  /** 화면의 주 버튼이 따로 있으면 `secondary`로 흰 버튼을 쓴다 */
  variant?: 'primary' | 'secondary'
}

type ShareStatus = 'idle' | 'copied' | 'failed'
type ShareMethod = 'web_share' | 'copy_link'

/** 공유로 들어온 방문을 GA4에서 구분하는 표시 (F-ANL). 나눠 준 방법과 어떤 트리인지만 담는다 */
function shareUrlOf(path: string, method: ShareMethod, targetType: string): string {
  const query = new URLSearchParams({
    utm_source: 'share',
    utm_medium: method,
    utm_campaign: targetType,
  })
  return `${window.location.origin}${path}?${query}`
}

/**
 * 손가락으로 조작하는 기기(모바일)인지. PC 브라우저도 Web Share API를 지원하지만
 * PC에서는 OS 공유 창보다 링크 복사가 자연스러우므로 모바일에서만 공유 시트를 쓴다.
 */
function prefersShareSheet(): boolean {
  return (
    typeof navigator.share === 'function' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  )
}

/**
 * 공유 (F-TRE-02): 모바일은 기기 공유 시트, PC나 공유 시트가 없는 환경은 링크 복사.
 * 복사도 막히면 링크를 직접 복사할 수 있게 보여 준다.
 */
export function ShareButton({ path, title, targetType, variant = 'primary' }: ShareButtonProps) {
  const [status, setStatus] = useState<ShareStatus>('idle')
  const copyUrl = shareUrlOf(path, 'copy_link', targetType)

  const handleShare = async () => {
    if (prefersShareSheet()) {
      try {
        await navigator.share({ title, url: shareUrlOf(path, 'web_share', targetType) })
        track('tree_share', { method: 'web_share', target_type: targetType })
        return
      } catch (error) {
        // 사용자가 공유 시트를 닫은 경우는 그대로 끝낸다. 다른 실패는 복사로 넘어간다
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const copied = await copyText(copyUrl)
    if (copied) track('tree_share', { method: 'copy_link', target_type: targetType })
    setStatus(copied ? 'copied' : 'failed')
    if (copied) window.setTimeout(() => setStatus('idle'), 2000)
  }

  const label = (
    <span className="inline-flex items-center gap-2">
      <Share2 className="size-4" aria-hidden />
      {strings.me.share}
    </span>
  )

  return (
    <div className="flex flex-col items-center gap-2">
      {variant === 'primary' ? (
        <PixelActionButton onClick={() => void handleShare()}>{label}</PixelActionButton>
      ) : (
        <PixelButton
          border={pixelBorder.dialog}
          fill={pixelFill}
          onClick={() => void handleShare()}
        >
          {label}
        </PixelButton>
      )}
      <p role="status" className="min-h-5 text-center text-sm text-secondary">
        {status === 'copied' && strings.me.copied}
        {status === 'failed' && strings.me.copyFailed}
      </p>
      {status === 'failed' && (
        <input
          readOnly
          value={copyUrl}
          aria-label={strings.me.shareLink}
          onFocus={(event) => event.currentTarget.select()}
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm"
        />
      )}
    </div>
  )
}
