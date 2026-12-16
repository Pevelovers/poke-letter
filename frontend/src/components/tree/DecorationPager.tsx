import { track } from '@/lib/analytics'
import type { PageInfo } from '@/api/types'
import { strings } from '@/config/strings'

export interface DecorationPagerProps {
  page: PageInfo
  onPageChange: (page: number) => void
}

/** 화살표 도트 한 칸(px) */
const ARROW_DOT = 2
/** 오른쪽 화살표의 줄마다 도트가 놓이는 칸 (위에서 아래로). 왼쪽 화살표는 좌우를 뒤집는다 */
const ARROW_COLUMNS = [0, 1, 2, 3, 2, 1, 0]

/**
 * 장식을 10개씩 넘겨 본다 (POL-TRE-04). 한 페이지뿐이면 숨긴다.
 * 게임 배경 위에 바탕과 테두리 없이 도트 화살표와 쪽 번호만 올린다. 색은 장면이 밤이면 밝게, 낮이면 어둡게 한다
 */
export function DecorationPager({ page, onPageChange }: DecorationPagerProps) {
  if (page.totalPages <= 1) return null
  return (
    <nav
      className="flex items-center justify-center gap-1 text-[#f8f8f8] [[data-time=day]_&]:text-[#5f6868]"
      aria-label="장식 페이지"
    >
      <ArrowButton
        direction="left"
        label={strings.tree.prevPage}
        disabled={page.number === 0}
        onClick={() => {
          track('tree_page', { page_number: page.number - 1 + 1 })
          onPageChange(page.number - 1)
        }}
      />
      <span className="min-w-10 text-center font-game text-sm tabular-nums">
        {strings.tree.page(page.number + 1, page.totalPages)}
      </span>
      <ArrowButton
        direction="right"
        label={strings.tree.nextPage}
        disabled={page.number + 1 >= page.totalPages}
        onClick={() => {
          track('tree_page', { page_number: page.number + 1 + 1 })
          onPageChange(page.number + 1)
        }}
      />
    </nav>
  )
}

function ArrowButton({
  direction,
  label,
  disabled,
  onClick,
}: {
  direction: 'left' | 'right'
  label: string
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="pointer-events-auto flex h-6 w-8 items-center justify-center transition-transform active:scale-95 disabled:opacity-40"
    >
      <svg
        aria-hidden
        width={4 * ARROW_DOT}
        height={ARROW_COLUMNS.length * ARROW_DOT}
        viewBox={`0 0 4 ${ARROW_COLUMNS.length}`}
        shapeRendering="crispEdges"
        fill="currentColor"
        className={direction === 'left' ? '-scale-x-100' : undefined}
      >
        {ARROW_COLUMNS.map((column, row) => (
          <rect key={row} x={column} y={row} width="1" height="1" />
        ))}
      </svg>
    </button>
  )
}
