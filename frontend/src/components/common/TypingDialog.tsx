import { useEffect, useEffectEvent } from 'react'

import { DialogFrame } from '@/components/common/DialogFrame'
import { useTypewriter } from '@/hooks/useTypewriter'

/**
 * 문구가 한 글자씩 나오는 게임 대화상자 (랜딩 헤드라인).
 * - 아직 나오지 않은 글자도 투명하게 자리를 잡고 있어, 글이 나오는 동안 줄바꿈이나 높이가 흔들리지 않는다.
 *   화면 읽기 프로그램에는 전체 문구가 한 번에 읽힌다
 * - 나오는 중에 누르면 전체를 바로 보여 준다. 안에 버튼이 있다면 글이 다 나오기를 기다리지 않고 누를 수 있다
 * - 문구(`text`)가 바뀌면 처음부터 다시 쓴다
 * - 문구가 다 나오면 `onTyped`를 한 번 부른다 (그 뒤 몇 초 동안 보여 주고 문구를 바꾸고 싶을 때)
 * - 문구를 감싸는 태그는 기본이 `h1`이다. 화면에 제목이 따로 있으면 `as="p"`로 둔다
 */
interface TypingDialogProps {
  text: string
  className?: string
  onTyped?: () => void
  as?: 'h1' | 'p'
}

export function TypingDialog(props: TypingDialogProps) {
  return <TypingDialogBody key={props.text} {...props} />
}

function TypingDialogBody({ text, className, onTyped, as: Text = 'h1' }: TypingDialogProps) {
  const { visible, hidden, done, skip } = useTypewriter(text)
  // 부모가 새 함수를 넘겨도 다시 부르지 않도록, 문구가 다 나온 순간에만 최신 함수를 한 번 부른다
  const typed = useEffectEvent(() => onTyped?.())
  useEffect(() => {
    if (done) typed()
  }, [done])
  return (
    <DialogFrame className={className} onClick={skip}>
      <Text className="text-[length:inherit] leading-[inherit] whitespace-pre-line">
        <span data-testid="typed-text">{visible}</span>
        <span className="opacity-0">{hidden}</span>
      </Text>
    </DialogFrame>
  )
}
