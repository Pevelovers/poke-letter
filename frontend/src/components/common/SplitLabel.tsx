/**
 * 반반 그라데이션 버튼의 글자. 첫 공백을 가운데(50%) 경계에 맞춰, 경계가 글자 위에 걸치지 않고 두 단어 사이에 오게 한다.
 * 예: "포켓몬 유나이트"는 "포켓몬"이 경계 왼쪽, "유나이트"가 오른쪽에 붙는다.
 * 공백이 없으면 그냥 글자로 둔다. 읽어 주는 이름은 전체 글자라서, 쓰는 쪽이 버튼에 `aria-label={text}`를 준다
 */
export function SplitLabel({ text }: { text: string }) {
  const at = text.indexOf(' ')
  if (at < 0) return text
  return (
    <span aria-hidden className="grid w-full grid-cols-2 whitespace-nowrap">
      {/* 공백 한 칸(약 0.5em)을 경계 양쪽으로 반씩 나눈다 */}
      <span className="justify-self-end pr-[0.25em]">{text.slice(0, at)}</span>
      <span className="justify-self-start pl-[0.25em]">{text.slice(at + 1)}</span>
    </span>
  )
}
