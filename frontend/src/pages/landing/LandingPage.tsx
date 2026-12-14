import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { configQuery, landingQuery, pokemonTreeQuery } from '@/api/queries'
import { ActionButton } from '@/components/common/ActionButton'
import { PageLayout } from '@/components/layout/PageLayout'
import { TreeScene } from '@/components/tree/TreeScene'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { toPublicDecoration } from '@/lib/public-letter-decoration'

/** `/` 지금 인기 있는 포켓몬 트리와 시작 버튼 (US-01 1단계, F-LND-01). 남은 날(D-day)은 헤더에 있다 */
export function LandingPage() {
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  // 접수가 끝나면 배너를 내린다. 마감 뒤에도 주소로는 편지를 읽을 수 있다
  const showUniteBanner = !config?.uniteCloseAt || now.getTime() < Date.parse(config.uniteCloseAt)

  return (
    <PageLayout className="gap-6">
      <section className="flex flex-col items-center gap-3 pt-4 text-center">
        <h1 className="text-2xl leading-snug whitespace-pre-line">{strings.landing.headline}</h1>
      </section>

      <PopularTree now={now} />

      <section className="flex flex-col gap-3">
        <ActionButton asChild>
          <Link to="/login">{strings.landing.start}</Link>
        </ActionButton>
        <ActionButton asChild variant="secondary">
          <Link to="/pokemon">{strings.pokemonTree.findEntry}</Link>
        </ActionButton>
      </section>

      {showUniteBanner && (
        <Link
          to="/unite-tree"
          className="flex flex-col gap-1 rounded-xl bg-card px-4 py-3 text-center shadow-sm active:bg-muted"
        >
          <span className="text-lg">{strings.unite.bannerTitle}</span>
          <span className="text-sm text-muted-foreground">{strings.unite.bannerDescription}</span>
        </Link>
      )}
    </PageLayout>
  )
}

/**
 * 지금 인기 있는 포켓몬 트리 (F-LND-01, POL-LND-01·02, #117). 서버가 6시간 구간마다 고른 트리의 장식을 달고,
 * 그 포켓몬이 트리 바닥을 걸어 다녀 어떤 포켓몬의 트리인지 바로 보이게 한다.
 * 트리가 하나도 없으면 빈 트리와 첫 편지 안내를 보여 준다 (MR-14)
 */
function PopularTree({ now }: { now: Date }) {
  const { data: landing } = useQuery(landingQuery)
  const popular = landing?.popular ?? null
  const dexNo = popular?.pokemon.dexNo
  const { data: tree } = useQuery({
    ...pokemonTreeQuery(dexNo ?? 0, 0),
    enabled: dexNo !== undefined,
  })

  if (!popular) {
    return (
      <section className="flex flex-col gap-3">
        <TreeScene decorations={[]} now={now} />
        {landing && (
          <p className="text-center text-sm text-muted-foreground">{strings.landing.noPopular}</p>
        )}
      </section>
    )
  }

  const { pokemon } = popular
  return (
    // 어떤 포켓몬의 트리인지는 바닥을 걷는 포켓몬과 아래 버튼으로 알린다 (2026-12-15, 제목·편지 수 문구 삭제)
    <section className="flex flex-col gap-3" aria-label={strings.landing.popularTree(pokemon.name)}>
      <TreeScene
        decorations={tree?.decorations.map(toPublicDecoration) ?? []}
        now={now}
        walker={{ imageUrl: pokemon.imageUrl, name: pokemon.name }}
      />
      <ActionButton asChild variant="outline">
        <Link to="/pokemon/$dexNo" params={{ dexNo: String(pokemon.dexNo) }}>
          {strings.landing.visitPopular(pokemon.name)}
        </Link>
      </ActionButton>
    </section>
  )
}
