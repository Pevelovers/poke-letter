import type { ReactNode } from 'react'

interface SelectionCardProps {
  /** 칸 전체를 덮는 링크. 모양(className)과 안 내용(children)을 받아 `<Link>`로 그려 준다 */
  link: (props: { className: string; children: ReactNode }) => ReactNode
  label: string
  value: string
  image: ReactNode
  /** 오른쪽 위에 놓는 아이콘만 있는 랜덤 버튼 */
  random: ReactNode
  className?: string
}

/**
 * 작성 화면의 선택 칸 (포켓몬·볼). 위에 라벨, 아래에 그림과 이름을 한 줄로 두고, 누르면 선택기로 간다.
 * 칸 오른쪽 위의 랜덤 버튼은 링크 안에 넣을 수 없어 링크 위에 겹쳐 둔다
 */
export function SelectionCard({
  link,
  label,
  value,
  image,
  random,
  className,
}: SelectionCardProps) {
  return (
    <div className={`relative h-[92px] rounded-xl border border-border bg-card ${className ?? ''}`}>
      {link({
        className:
          'flex h-full flex-col justify-between rounded-xl px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring',
        children: (
          <>
            <span className="pr-10 text-xs text-muted-foreground">{label}</span>
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex size-14 shrink-0 items-center justify-center">{image}</span>
              <span className="min-w-0 flex-1 truncate font-game text-base">{value}</span>
            </span>
          </>
        ),
      })}
      <div className="absolute top-1.5 right-1.5">{random}</div>
    </div>
  )
}
