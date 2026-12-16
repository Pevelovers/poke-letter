import { X } from 'lucide-react'
import { useRef, type ComponentProps } from 'react'

import { track } from '@/lib/analytics'
import { strings } from '@/config/strings'
import { cn } from '@/lib/utils'

import { PixelButton } from './PixelButton'
import { PixelInput } from './PixelInput'
import { pixelBorder } from './pixel-border'

type PixelSearchInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
  value: string
  onValueChange: (value: string) => void
  /** 확인 버튼이나 엔터로 입력을 끝냈을 때 (예: 검색 결과가 보이게 스크롤) */
  onConfirm?: () => void
}

/**
 * 도트 검색 칸. 오른쪽에 빨간 도트 "확인" 버튼을 두어, 누르면 입력을 끝내고 모바일 키패드를 내린다.
 * 엔터(키패드의 검색·이동)도 같다. 브라우저 기본 지우기(×) 대신 lucide `X` 아이콘 버튼으로 지운다
 */
export function PixelSearchInput({
  value,
  onValueChange,
  onConfirm,
  className,
  onKeyDown,
  ...props
}: PixelSearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  // 검색어는 보내지 않고, 검색을 썼다는 것만 화면마다 한 번 센다
  const searched = useRef(false)
  const done = () => {
    inputRef.current?.blur()
    onConfirm?.()
  }

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="relative min-w-0 flex-1">
        <PixelInput
          ref={inputRef}
          type="search"
          enterKeyHint="done"
          value={value}
          onChange={(event) => {
            if (!searched.current && event.target.value.trim() !== '') {
              searched.current = true
              track('search_use')
            }
            onValueChange(event.target.value)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            if (event.key === 'Enter') done()
          }}
          // 브라우저 기본 지우기 버튼은 감추고 아래 X 버튼을 쓴다
          className="pr-11 [&::-webkit-search-cancel-button]:appearance-none"
          {...props}
        />
        {value !== '' && (
          <button
            type="button"
            aria-label={strings.common.clearInput}
            onClick={() => {
              onValueChange('')
              inputRef.current?.focus()
            }}
            className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center text-[#5F6868] outline-none active:brightness-75"
          >
            <X aria-hidden className="size-5" strokeWidth={2.5} />
          </button>
        )}
      </div>
      <PixelButton
        type="button"
        border={pixelBorder.red}
        className="w-auto shrink-0 px-5"
        onClick={done}
      >
        {strings.common.confirm}
      </PixelButton>
    </div>
  )
}
