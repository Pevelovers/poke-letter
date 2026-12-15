import { WithBrand } from '@/components/common/BrandName'
import { appConfig } from '@/config/app'
import { credits } from '@/config/assets'
import { strings } from '@/config/strings'

/**
 * 비공식 팬 프로젝트 고지 (F-OPS-01, POL-IP-01)와 개인정보 처리방침 링크. 고지라 읽기 쉬운 font-sans를 쓴다.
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
        <a href={credits.dpptFont.url} className="underline" target="_blank" rel="noreferrer">
          {credits.dpptFont.name}
        </a>{' '}
        ({credits.dpptFont.author},{' '}
        <a
          href={credits.dpptFont.licenseUrl}
          className="underline"
          target="_blank"
          rel="noreferrer"
        >
          {credits.dpptFont.license}
        </a>
        )
      </p>
    </footer>
  )
}
