import { WithBrand } from '@/components/common/BrandName'
import { PageLayout } from '@/components/layout/PageLayout'
import { appConfig } from '@/config/app'
import { strings } from '@/config/strings'

const fill = (text: string) => text.replaceAll('{email}', appConfig.contactEmail)

/** `/privacy` 개인정보 처리방침 (SCR-08, F-OPS-02). 누구나 볼 수 있다. 읽기 쉬운 font-sans를 쓴다 */
export function PrivacyPage() {
  const { privacy } = strings

  return (
    <PageLayout className="gap-6 font-sans">
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl">{privacy.title}</h1>
        <p className="text-sm text-muted-foreground">{privacy.effectiveDate}</p>
      </section>
      <p className="text-sm leading-relaxed">
        <WithBrand text={privacy.intro} />
      </p>
      {privacy.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">{section.heading}</h2>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
            {section.items.map((item) => (
              <li key={item} className="break-words">
                <WithBrand text={fill(item)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </PageLayout>
  )
}
