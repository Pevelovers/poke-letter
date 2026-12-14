import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { configQuery, landingQuery, pokemonTreeQuery } from '@/api/queries'
import { ActionButton } from '@/components/common/ActionButton'
import { RevealBadge } from '@/components/common/RevealBadge'
import { PageLayout } from '@/components/layout/PageLayout'
import { TreeScene } from '@/components/tree/TreeScene'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { toPublicDecoration } from '@/lib/public-letter-decoration'

/** 기본 공개 시각. 설정을 받기 전에도 화면을 그리기 위해 쓴다 */
const DEFAULT_REVEAL_AT = '2026-12-25T00:00:00+09:00'

/** `/` 공개일, 지금 인기 있는 포켓몬 트리, 시작 버튼 (US-01 1단계, F-LND-01) */
export function LandingPage() {
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const revealAt = config?.revealAt ?? DEFAULT_REVEAL_AT
  const revealed = now.getTime() >= Date.parse(revealAt)
  // 접수가 끝나면 배너를 내린다. 마감 뒤에도 주소로는 편지를 읽을 수 있다
  const showUniteBanner = !config?.uniteCloseAt || now.getTime() < Date.parse(config.uniteCloseAt)

  return (
    <PageLayout className="gap-6">
      <section className="flex flex-col items-center gap-3 pt-4 text-center">
        <RevealBadge revealAt={revealAt} revealed={revealed} now={now} />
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
    <section className="flex flex-col gap-3" aria-labelledby="popular-tree-title">
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-sm text-muted-foreground">{strings.landing.popularTitle}</p>
        <h2 id="popular-tree-title" className="text-xl">
          {strings.landing.popularTree(pokemon.name)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {popular.basis === 'RECENT'
            ? strings.landing.popularRecent(popular.letterCount)
            : strings.landing.popularAllTime(popular.letterCount)}
        </p>
      </div>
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
