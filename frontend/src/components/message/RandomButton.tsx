import { Dices } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface RandomButtonProps {
  label: string
  /** 화면 읽기용 설명. 없으면 label을 그대로 읽는다 */
  ariaLabel?: string
  onClick: () => void
  disabled?: boolean
}

/** 작성 화면의 "랜덤" 버튼 (포켓몬·볼 공용) */
export function RandomButton({ label, ariaLabel, onClick, disabled }: RandomButtonProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      className="h-11 flex-1 rounded-xl px-4 font-game text-base"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      <Dices aria-hidden />
      {label}
    </Button>
  )
}

/** 아이콘만 있는 랜덤 버튼. 선택 칸 모서리에 놓는다 (글자 대신 `ariaLabel`로 읽어 준다) */
export function RandomIconButton({
  ariaLabel,
  onClick,
  disabled,
}: {
  ariaLabel: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      className="size-9 shrink-0 rounded-lg"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      <Dices aria-hidden />
    </Button>
  )
}
