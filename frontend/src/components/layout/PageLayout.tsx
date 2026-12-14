import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { BrandName } from '@/components/common/BrandName'
import { strings } from '@/config/strings'
import { cn } from '@/lib/utils'

import { NoticeFooter } from './NoticeFooter'

interface PageLayoutProps {
  children: ReactNode
  /** 헤더 오른쪽 (로그아웃 버튼 등) */
  headerRight?: ReactNode
  /** 헤더 왼쪽. 없으면 서비스 이름을 보여 준다 */
  headerLeft?: ReactNode
  hideHeader?: boolean
  className?: string
}

/**
 * 모든 화면의 뼈대. 모바일 폭(360px 안팎) 기준으로 그리고,
 * 데스크톱에서는 가운데 정렬된 모바일 폭으로 보여 준다 (ENV-03).
 * 비공식 고지는 모든 화면 하단에 둔다 (POL-IP-01).
 */
export function PageLayout({
  children,
  headerRight,
  headerLeft,
  hideHeader = false,
  className,
}: PageLayoutProps) {
  return (
    <div className="flex min-h-svh justify-center bg-muted">
      <div className="flex w-full max-w-md flex-col bg-background">
        {!hideHeader && (
          // 왼쪽 메인 타이틀(서비스 이름), 가운데 서브 타이틀, 오른쪽 버튼. 가운데가 늘 화면 가운데에 오도록 3칸으로 나눈다
          <header className="grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
            <div className="flex min-w-0 items-center justify-self-start">
              {headerLeft ?? (
                <Link
                  to="/"
                  // 서비스 이름은 글자 선택·끌어 옮기기를 막는다
                  draggable={false}
                  className="text-xl text-primary select-none [-webkit-user-drag:none]"
                >
                  <BrandName />
                </Link>
              )}
            </div>
            {/* 뒤로 가기 헤더처럼 화면 제목이 따로 있으면 서브 타이틀은 두지 않는다 */}
            <p className="truncate text-center text-sm text-muted-foreground select-none">
              {headerLeft ? null : strings.subtitle}
            </p>
            <div className="flex items-center gap-1 justify-self-end">{headerRight}</div>
          </header>
        )}
        <main className={cn('flex flex-1 flex-col px-4 pb-6', className)}>{children}</main>
        <NoticeFooter />
      </div>
    </div>
  )
}
