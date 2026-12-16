import { useId, type ComponentProps, type ReactNode } from 'react'

import { PixelInput, PixelTextarea } from '@/components/common/PixelInput'
import { Textarea } from '@/components/ui/textarea'
import { countChars } from '@/lib/text'
import { cn } from '@/lib/utils'

interface FieldShellProps {
  id: string
  label: string
  value: string
  maxLength: number
  error?: string
  /** 라벨을 화면에서 숨기고 읽기용으로만 둔다 */
  hideLabel?: boolean
  children: React.ReactNode
}

/** 라벨, 글자 수(`12/20`), 오류 문구를 같은 모양으로 감싼다 (F-MSG-03) */
function FieldShell({ id, label, value, maxLength, error, hideLabel, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium'}>
          {label}
        </label>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {countChars(value)}/{maxLength}
        </span>
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

type TextFieldProps = Omit<
  ComponentProps<typeof PixelInput>,
  'onChange' | 'value' | 'maxLength'
> & {
  label: string
  value: string
  onValueChange: (value: string) => void
  /** 글자 수 제한. 이모지도 한 글자로 센다 */
  maxLength: number
  error?: string
  hideLabel?: boolean
  /** 입력 칸 오른쪽에 나란히 놓는 것 (확인 버튼) */
  action?: ReactNode
}

/** 한 줄 입력. 제한을 넘는 입력은 받지 않는다 */
export function TextField({
  label,
  value,
  onValueChange,
  maxLength,
  error,
  hideLabel,
  action,
  className,
  ...props
}: TextFieldProps) {
  const id = useId()
  return (
    <FieldShell
      id={id}
      label={label}
      value={value}
      maxLength={maxLength}
      error={error}
      hideLabel={hideLabel}
    >
      <div className="flex gap-2">
        <PixelInput
          id={id}
          value={value}
          onChange={(event) => onValueChange(limitChars(event.target.value, maxLength))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={className}
          {...props}
        />
        {action}
      </div>
    </FieldShell>
  )
}

type TextAreaFieldProps = Omit<
  ComponentProps<typeof Textarea>,
  'onChange' | 'value' | 'maxLength'
> & {
  label: string
  value: string
  onValueChange: (value: string) => void
  maxLength: number
  error?: string
  /** 도트풍 입력 칸으로 그린다 (편지 작성 칸) */
  pixel?: boolean
}

/** 여러 줄 입력. 줄바꿈을 허용한다 (POL-MSG-01) */
export function TextAreaField({
  label,
  value,
  onValueChange,
  maxLength,
  error,
  pixel = false,
  className,
  ...props
}: TextAreaFieldProps) {
  const id = useId()
  const Input = pixel ? PixelTextarea : Textarea
  return (
    <FieldShell id={id} label={label} value={value} maxLength={maxLength} error={error}>
      <Input
        id={id}
        value={value}
        onChange={(event) => onValueChange(limitChars(event.target.value, maxLength))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={pixel ? className : cn('min-h-40 rounded-xl bg-card text-base', className)}
        {...props}
      />
    </FieldShell>
  )
}

function limitChars(value: string, maxLength: number): string {
  return countChars(value) > maxLength ? Array.from(value).slice(0, maxLength).join('') : value
}
