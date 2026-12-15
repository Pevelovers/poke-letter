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
