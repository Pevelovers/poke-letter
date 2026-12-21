import type { PokemonPrivacy } from '@/pages/me/usePokemonPrivacy'
import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { ContentDialog } from '@/components/common/ContentDialog'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useTrackOnce } from '@/hooks/useTrackOnce'

const label = '포켓몬에게 쓴 편지를 나만 보기'
const errorMessage = '설정을 저장하지 못했어요. 다시 시도해 주세요.'

export function PokemonPrivacySwitch({
  privacy,
  revealed,
}: {
  privacy: PokemonPrivacy
  revealed: boolean
}) {
  const id = useId()
  const { available, hidden, save } = privacy
  return (
    <>
      <div className="flex items-center justify-between gap-3 font-game">
        <span className="text-left break-keep">{label}</span>
        <PixelButton
          type="button"
          role="switch"
          aria-label={label}
          aria-describedby={id}
          aria-checked={hidden}
          border={hidden ? pixelBorder.green : pixelBorder.dialog}
          fill={hidden ? undefined : pixelFill}
          className="h-11 w-24 shrink-0 gap-2"
          disabled={!available || save.isPending}
          onClick={() => save.mutate({ place: 'settings', pick: hidden ? 'public' : 'private' })}
        >
          {!available ? '—' : save.isPending ? '저장 중' : hidden ? '켜짐' : '꺼짐'}
        </PixelButton>
      </div>
      <p id={id} aria-live="polite" className="text-sm break-keep text-muted-foreground">
        {available &&
          (hidden
            ? '포켓몬에게 쓴 편지는 나만 읽을 수 있어요.'
            : revealed
              ? '포켓몬 트리를 찾아온 누구나 읽을 수 있어요.'
              : '12월 25일부터 포켓몬 트리를 찾아온 누구나 읽을 수 있어요.')}
      </p>
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}
    </>
  )
}

export function PokemonPrivacyDialog({
  pokemon,
  save,
  onClose,
}: {
  pokemon: { name: string; dexNo: number }
  save: PokemonPrivacy['save']
  onClose: () => void
}) {
  useTrackOnce('privacy_prompt_view', {})
  const shared = save.data?.pokemonLettersPrivate === false
  function dismiss() {
    if (save.isPending) return
    if (!shared) {
      save.mutate({ place: 'prompt', pick: 'dismiss' }, { onError: () => save.reset() })
    }
    onClose()
  }
  return (
    <ContentDialog onClose={dismiss} className="overflow-y-auto text-center break-keep sm:max-w-sm">
      <DialogHeader>
        <DialogTitle className="px-5 text-lg whitespace-pre-line">
          {'포켓몬에게 쓴 편지를\n다른 사람에게도 보여줄까요?'}
        </DialogTitle>
        <DialogDescription>
          포켓몬에게 쓴 편지를 모두 누구나 읽을 수 있어요.
          <br />
          쓴 편지는 각 포켓몬 트리에서 ★ 표시로 확인할 수 있어요.
          <br />
          나중에 ‘내 트리 관리’에서 바꿀 수 있어요.
        </DialogDescription>
      </DialogHeader>
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      {shared ? (
        <PixelButton asChild border={pixelBorder.green}>
          <Link to="/pokemon/$dexNo" params={{ dexNo: String(pokemon.dexNo) }}>
            {pokemon.name} 트리 보러 가기
          </Link>
        </PixelButton>
      ) : (
        <div className="flex gap-3">
          <PixelButton
            border={pixelBorder.dialog}
            fill={pixelFill}
            disabled={save.isPending}
            onClick={() =>
              save.mutate({ place: 'prompt', pick: 'private' }, { onSuccess: onClose })
            }
          >
            나만 보기
          </PixelButton>
          <PixelButton
            border={pixelBorder.green}
            disabled={save.isPending}
            onClick={() => save.mutate({ place: 'prompt', pick: 'public' })}
          >
            보여 주기
          </PixelButton>
        </div>
      )}
    </ContentDialog>
  )
}
