import { Fragment } from 'react'

import { strings } from '@/config/strings'
import { cn } from '@/lib/utils'

/**
 * 서비스 이름. 어디에 나오든 게임 문구 글꼴로 그린다. 'é'는 Pokemon DPPt가 그리므로,
 * 고지처럼 시스템 글꼴(font-sans)을 쓰는 곳에서도 서비스 이름은 같은 모양으로 보인다.
 */
export function BrandName({ className }: { className?: string }) {
  return <span className={cn('font-game', className)}>{strings.appName}</span>
}

/** 문구 안의 `{brand}` 자리를 BrandName으로 바꿔 그린다 */
export function WithBrand({ text }: { text: string }) {
  const parts = text.split('{brand}')
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <BrandName />}
          {part}
        </Fragment>
      ))}
    </>
  )
}
