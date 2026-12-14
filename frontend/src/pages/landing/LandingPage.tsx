import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { configQuery, landingQuery, pokemonTreeQuery } from '@/api/queries'
import { ActionButton } from '@/components/common/ActionButton'
import { DialogFrame } from '@/components/common/DialogFrame'
import { DelibirdSnow } from '@/components/landing/DelibirdSnow'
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
  // 딜리버드를 누르고 2초 뒤부터 5초 동안 대화상자 문구를 바꾼다
  const [snowing, setSnowing] = useState(false)

  return (
    <PageLayout
      className="gap-3"
      // 배경 이미지가 깔린 장면: 트리와 그 아래 대화상자(헤드라인). 장면 아래 버튼들은 배경 밖에 세로로 놓인다
      scene={
        <div className="flex flex-col gap-3">
          <DelibirdSnow onMessageChange={setSnowing} />
          <PopularTree now={now} />
          {/* 헤드라인은 트리 아래 게임 대화상자 안에 왼쪽 정렬로 둔다 (두 줄) */}
          {/* 눈송이(z-30)보다 앞에 둔다 */}
          <DialogFrame className="relative z-40">
            <h1 className="text-[length:inherit] leading-[inherit] whitespace-pre-line">
              {snowing ? strings.landing.snowStarted : strings.landing.headline}
            </h1>
          </DialogFrame>
        </div>
      }
    >
      <PopularTreeLink />
      <ActionButton asChild>
        <Link to="/login">{strings.landing.start}</Link>
      </ActionButton>
      <ActionButton asChild variant="secondary">
        <Link to="/pokemon">{strings.pokemonTree.findEntry}</Link>
      </ActionButton>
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

/** 랜딩 트리 크기 (50%) */
const TREE_SCALE = 0.5
/** 랜딩 트리 가로 위치: 화면 왼쪽에서 30% 지점 */
const TREE_ANCHOR = 0.3

/**
 * 인기 트리에는 가장 최근 편지 묶음만 단다. 편지를 오래된 순으로 10개씩 나눴을 때의 마지막 쪽이다(10개가 안 될 수 있다).
 * 트리 보기 응답은 최근 편지부터 오므로 앞에서 그만큼 자른다. 예: 14통이면 최근 4통
 */
function latestPage<T>(newestFirst: T[], letterCount: number): T[] {
  const count = letterCount % 10 || 10
  return newestFirst.slice(0, count)
}

/** 인기 트리로 가는 버튼. 인기 트리가 없으면 그리지 않는다 */
function PopularTreeLink() {
  const { data: landing } = useQuery(landingQuery)
  const pokemon = landing?.popular?.pokemon
  if (!pokemon) return null
  return (
    <ActionButton asChild variant="outline">
      <Link to="/pokemon/$dexNo" params={{ dexNo: String(pokemon.dexNo) }}>
        {strings.landing.visitPopular(pokemon.name)}
      </Link>
    </ActionButton>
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
        <TreeScene decorations={[]} now={now} treeScale={TREE_SCALE} treeAnchor={TREE_ANCHOR} />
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
        decorations={latestPage(tree?.decorations ?? [], popular.letterCount).map(
          toPublicDecoration,
        )}
        now={now}
        walker={{ imageUrl: pokemon.imageUrl, name: pokemon.name }}
        treeScale={TREE_SCALE}
        treeAnchor={TREE_ANCHOR}
      />
    </section>
  )
}
