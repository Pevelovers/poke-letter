import { Fragment } from 'react'

import { credits } from '@/config/assets'
import { strings } from '@/config/strings'

/** 출처를 표기하는 글꼴: 영문·숫자·기호(DPPt)와 한글(Mona를 줄인 Pixel Hangul) */
const fontCredits = [credits.dpptFont, credits.hangulFont]

/** 글꼴 출처와 라이선스. 개인정보 처리방침(/privacy) 맨 아래에 둔다 (#207) */
export function FontCredits({ className }: { className?: string }) {
  return (
    <p className={className}>
      {strings.notice.fontCredit}:{' '}
      {fontCredits.map((credit, index) => (
        <Fragment key={credit.name}>
          {index > 0 && '; '}
          <a href={credit.url} className="underline" target="_blank" rel="noreferrer">
            {credit.name}
          </a>{' '}
          ({credit.author},{' '}
          <a href={credit.licenseUrl} className="underline" target="_blank" rel="noreferrer">
            {credit.license}
          </a>
          )
        </Fragment>
      ))}
    </p>
  )
}
