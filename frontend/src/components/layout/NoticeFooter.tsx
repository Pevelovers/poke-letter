import { Fragment } from 'react'

import { WithBrand } from '@/components/common/BrandName'
import { appConfig } from '@/config/app'
import { credits } from '@/config/assets'
import { strings } from '@/config/strings'

/** 하단 고지에 출처를 표기하는 글꼴: 영문·숫자·기호(DPPt)와 한글(Mona를 줄인 Pixel Hangul) */
const fontCredits = [credits.dpptFont, credits.hangulFont]

/**
 * 비공식 팬 프로젝트 고지 (F-OPS-01, POL-IP-01)와 개인정보 처리방침 링크. 고지라 읽기 쉬운 font-sans(기기 기본 글꼴)를 쓴다.
 * 화면의 다른 글자와 달리 선택·끌기가 된다(select-text). 연락처 메일을 복사할 수 있게 한다 (#218).
 * 라우터 밖에서도 그려지도록 처리방침 링크는 일반 <a>로 둔다. 하던 화면을 유지하도록 새 창에서 연다 (#217)
 */
export function NoticeFooter() {
  return (
    <footer className="border-t border-border px-4 py-5 font-sans text-xs leading-relaxed text-muted-foreground select-text">
      <p className="font-semibold">{strings.notice.title}</p>
      {strings.notice.lines.map((line) => (
        <p key={line}>
          <WithBrand text={line} />
        </p>
      ))}
      <p className="mt-1">{strings.notice.contact(appConfig.contactEmail)}</p>
      <p className="mt-1">
        <a
          href="/privacy"
          className="font-semibold underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          {strings.notice.privacyLink}
        </a>
      </p>
      <p className="mt-1">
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
    </footer>
  )
}
