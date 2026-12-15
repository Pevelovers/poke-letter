import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { BrandName } from '@/components/common/BrandName'
import { strings } from '@/config/strings'

/**
 * 모든 화면이 쓰는 헤더. 서비스 이름과 부제를 같은 크기로 한 줄에 잇고("PokéLetter — …"), 오른쪽에 버튼을 둔다.
 * 서비스 이름을 누르면 처음 화면으로 간다. 화면이 좁으면 부제만 말줄임으로 줄인다. 헤더는 배경 이미지 밖에 둔다.
 * - `subtitle`: 부제. 없으면 기본 부제다. 화면마다 바꿀 수 있다 (예: 유나이트 작별 트리)
 * - `left`: 서비스 이름과 부제 대신 왼쪽에 둘 내용 (뒤로 가기 + 제목 등)
 * - `right`: 오른쪽 버튼 (로그아웃 등)
 */
export function AppHeader({
  subtitle = strings.subtitle,
  left,
  right,
}: {
  subtitle?: string
  left?: ReactNode
  right?: ReactNode
}) {
  return (
    <header className="flex h-14 items-center justify-between gap-2 px-4">
      {left ?? (
        <div className="flex min-w-0 items-baseline gap-1.5 text-base select-none">
          <Link
            to="/"
            // 서비스 이름은 글자 선택·끌어 옮기기를 막는다
            draggable={false}
            className="shrink-0 text-primary [-webkit-user-drag:none]"
          >
            <BrandName />
          </Link>
          <p className="truncate text-muted-foreground">{subtitle}</p>
        </div>
      )}
      <div className="flex shrink-0 items-center gap-1">{right}</div>
    </header>
  )
}
