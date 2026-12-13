import { WithBrand } from '@/components/common/BrandName'
import { appConfig } from '@/config/app'
import { strings } from '@/config/strings'

const fill = (text: string) => text.replaceAll('{email}', appConfig.contactEmail)

/**
 * 개인정보 처리방침 본문 (F-OPS-02). `/privacy` 화면과 트리 만들기의 확인 창이 함께 쓴다.
 * 긴 법적 문서라 기기 기본 글꼴(font-system)로 그리고, 아동도 이해하도록 쉬운 요약을 먼저 보여 준다 (제22조의2 ③)
 */
export function PrivacyContent({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const { privacy } = strings
  const Heading = headingLevel === 2 ? 'h2' : 'h3'

  return (
    <div className="flex flex-col gap-6 font-system">
      <p className="text-sm text-muted-foreground">{privacy.effectiveDate}</p>
      <p className="text-sm leading-relaxed">
        <WithBrand text={privacy.intro} />
      </p>
      <section className="flex flex-col gap-2 rounded-lg bg-muted p-4">
        <Heading className="font-system text-base font-semibold">{privacy.summaryTitle}</Heading>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed">
          {privacy.summary.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      {privacy.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <Heading className="font-system text-base font-semibold">{section.heading}</Heading>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
            {section.items.map((item) => (
              <li key={item} className="break-words">
                <WithBrand text={fill(item)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
