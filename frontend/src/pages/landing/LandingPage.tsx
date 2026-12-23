import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { landingShiny } from '@/lib/companions'
import { track } from '@/lib/analytics'
import { configQuery, landingQuery, pokemonTreeQuery } from '@/api/queries'
import { PixelImage } from '@/components/common/PixelImage'
import { assets, spriteSize } from '@/config/assets'
import { PixelButton } from '@/components/common/PixelButton'
import { SplitLabel } from '@/components/common/SplitLabel'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { TypingDialog } from '@/components/common/TypingDialog'
import { DelibirdSnow } from '@/components/landing/DelibirdSnow'
import { Countdown } from '@/components/common/Countdown'
import { PageLayout } from '@/components/layout/PageLayout'
import { SceneTreeIntro } from '@/components/layout/SceneTreeIntro'
import { TreeScene } from '@/components/tree/TreeScene'
import { strings } from '@/config/strings'
import { LETTERS_CLOSE_AT, SERVICE_END_AT, UNITE_CLOSE_AT } from '@/config/season'
import { useNow } from '@/hooks/useNow'
import { toPublicDecoration } from '@/lib/public-letter-decoration'
import { wasSceneZoomed } from '@/lib/scene-zoom-memory'
import { LANDING_TREE_ANCHOR, LANDING_TREE_SCALE } from '@/lib/tree-geometry'

import type { LandingStep } from './landing-step'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** 아래 화면의 "뒤로"로 올라온 방문. 랜딩의 "뒤로"가 그 화면으로 되돌아가지 않게 한다 (#296) */
    backToParent?: boolean
  }
}

/** 친구 안내 문구가 다 나온 뒤 질문("누구에게 보낼까?")으로 돌아가기까지(ms) */
export const FRIEND_GUIDE_MS = 5000

/** 친구 안내: 없음 → 글자가 나오는 중 → 다 나와서 보여 주는 중 */
type FriendGuide = 'off' | 'typing' | 'shown'

/**
 * `/` 랜딩. 그림(장면)은 위에 두고, 아래의 대화상자와 버튼만 단계마다 바뀐다. 단계는 주소(`?step=`)에 남긴다.
 * 처음(편지 보내기/받기) → 편지 보내기(친구/포켓몬/유나이트).
 * "친구"는 단계가 아니다: 누르면 같은 화면에서 대화상자 문구만 안내로 바뀌고, 다 나온 뒤 5초 뒤에 질문으로 돌아간다.
 * 남은 날(D-day)은 헤더에 있다.
 * `signupClosed`면 1/31 이후 새 계정으로 로그인하려다 돌아온 것이다. 대화상자에 가입 마감 안내를 보여 주고 주소의 표시는 지운다 (F-ACC-08)
 */
export function LandingPage({
  step,
  signupClosed = false,
}: {
  step?: LandingStep
  signupClosed?: boolean
}) {
  const now = useNow(1000)
  const christmas = now.getTime() >= Date.parse('2026-12-25T00:00:00+09:00')
  const { data: config } = useQuery(configQuery)
  const uniteCloseAt = config?.uniteCloseAt ?? UNITE_CLOSE_AT
  // 트리 화면에서 돌아왔으면 확대된 배경에서 줌아웃한다 (#238). 처음 들어온 랜딩은 그대로다
  const [zoomOut] = useState(wasSceneZoomed)
  const [snowMessage, setSnowMessage] = useState<string | null>(null)
  const [friend, setFriend] = useState<FriendGuide>('off')
  // 다른 단계로 가면 친구 안내는 끝낸다 (돌아왔을 때 다시 나타나지 않게)
  if (friend !== 'off' && step !== 'send') setFriend('off')
  // 가입 마감 안내는 다른 단계로 가거나 "친구"를 누를 때까지 보여 준다
  const [signupGuide, setSignupGuide] = useState(signupClosed ? { step } : null)
  if (signupGuide && signupGuide.step !== step) setSignupGuide(null)
  const navigate = useNavigate()
  useEffect(() => {
    // 새로고침하거나 주소를 공유해도 안내가 다시 나오지 않게, 읽은 뒤 바로 지운다
    if (signupClosed) void navigate({ to: '/', search: { step }, replace: true })
  }, [signupClosed, step, navigate])

  // 안내 문구가 다 나오면 5초 동안 보여 주고 질문으로 돌아간다
  useEffect(() => {
    if (friend !== 'shown') return
    const id = window.setTimeout(() => setFriend('off'), FRIEND_GUIDE_MS)
    return () => window.clearTimeout(id)
  }, [friend])

  if (now.getTime() >= Date.parse(SERVICE_END_AT)) {
    return (
      <PageLayout plainBackground className="items-center gap-3 pt-[8svh] text-center">
        <PixelImage
          src={assets.delibird}
          alt={strings.landing.delibird}
          width={spriteSize.pokemon.width}
          height={spriteSize.pokemon.height}
          scale={2}
          loading="eager"
        />
        <h1 className="text-xl">{strings.landing.ended}</h1>
        <p>{strings.landing.thanks}</p>
      </PageLayout>
    )
  }

  // 이전 마감 안내 주소로 들어와도 중간 단계 없이 트리를 연다.
  if (step === 'unite') return <Navigate to="/unite-tree" replace />

  const closed = now.getTime() >= LETTERS_CLOSE_AT
  const text =
    snowMessage ??
    (signupGuide
      ? strings.landing.signupClosed
      : friend !== 'off'
        ? closed
          ? strings.common.writingClosed
          : strings.landing.friendGuide
        : step === 'send'
          ? strings.landing.askRecipient
          : strings.landing.headline)
  // 눈 문구가 나오는 동안에는 안내 시간을 세지 않는다 (눈 문구가 끝나고 안내가 다 나온 뒤부터 센다)
  const handleTyped = () => {
    if (!snowMessage && friend === 'typing') setFriend('shown')
  }

  return (
    <PageLayout
      className="gap-3"
      sceneZoomOut={zoomOut}
      // 배경 이미지가 깔린 장면: 트리와 그 아래 대화상자. 장면 아래 버튼들은 배경 밖에 세로로 놓인다
      scene={
        <div className="flex flex-col gap-3">
          <DelibirdSnow
            key={String(christmas)}
            christmas={christmas}
            onMessageChange={setSnowMessage}
          />
          <PopularTree now={now} />
          {/* 눈송이(z-30)보다 앞에 둔다. 글자가 한 글자씩 나오고, 단계가 바뀌면 문구가 처음부터 다시 나온다 */}
          <TypingDialog className="relative z-40" text={text} onTyped={handleTyped} />
        </div>
      }
    >
      {/* 남은 시간은 "누구에게 보낼까?" 단계(?step=send)에서는 보이지 않는다 */}
      {step !== 'send' && config && (
        <LandingCountdown
          revealAt={config.revealAt}
          uniteCloseAt={uniteCloseAt}
          now={now.getTime()}
        />
      )}
      <LandingButtons
        step={step}
        onFriend={() => {
          setSignupGuide(null)
          setFriend((value) => (value === 'off' ? 'typing' : value))
        }}
      />
    </PageLayout>
  )
}

/** 단계별 버튼. 로그인이 필요한 일은 눌렀을 때 로그인으로 보낸다 (표시는 하지 않는다) */
function LandingButtons({ step, onFriend }: { step?: 'send'; onFriend: () => void }) {
  switch (step) {
    case 'send':
      return (
        <>
          {/* 받는 사람 세 가지는 한 줄에 나란히 둔다. 세 칸은 너비가 같고, 글자가 긴 유나이트만 글자를 12px로 줄여 칸 안에 넣는다. 폭이 359px 이하로 좁으면 유나이트 칸만 1.3배로 넓힌다 */}
          <div className="grid grid-cols-3 gap-2 max-[359px]:grid-cols-[1fr_1fr_1.3fr]">
            <PixelButton asChild border={pixelBorder.red}>
              <Link
                to="/pokemon"
                onClick={() => track('recipient_select', { target_type: 'pokemon' })}
              >
                {strings.landing.recipientPokemon}
              </Link>
            </PixelButton>
            {/* 친구 트리는 링크로만 들어가므로 이동하지 않고, 대화상자가 안내해 준다 */}
            <PixelButton
              border={pixelBorder.green}
              onClick={() => {
                track('recipient_select', { target_type: 'friend' })
                onFriend()
              }}
            >
              {strings.landing.recipientFriend}
            </PixelButton>
            <PixelButton asChild border={pixelBorder.unite} className="text-xs">
              <Link
                to="/unite-tree"
                aria-label={strings.landing.recipientUnite}
                onClick={() => track('recipient_select', { target_type: 'unite' })}
              >
                <SplitLabel text={strings.landing.recipientUnite} />
              </Link>
            </PixelButton>
          </div>
          <BackButton />
        </>
      )
    default:
      // 편지 보내기·받기는 가로로 나란히 둔다. 인기 트리는 그림 속 걷는 포켓몬으로만 보이고 이동 버튼은 없다
      return (
        <div className="grid grid-cols-2 gap-3">
          <PixelButton asChild border={pixelBorder.primary}>
            <Link to="/" search={{ step: 'send' }} data-track="landing_send">
              {strings.landing.sendLetter}
            </Link>
          </PixelButton>
          {/* 내 트리가 아직 없으면 /me가 트리 만들기를, 로그인 전이면 로그인 화면을 보여 준다 */}
          <PixelButton asChild border={pixelBorder.primary}>
            <Link to="/me" data-track="landing_receive">
              {strings.landing.receiveLetter}
            </Link>
          </PixelButton>
        </div>
      )
  }
}

// 주소로 바로 들어왔거나 트리 찾기에서 돌아온 경우에는 랜딩 첫 화면으로 간다.
function BackButton() {
  const router = useRouter()
  const navigate = useNavigate()
  const goBack = () => {
    if (router.history.canGoBack() && !router.state.location.state.backToParent) {
      router.history.back()
    } else {
      void navigate({ to: '/', search: {}, replace: true })
    }
  }
  return (
    <PixelButton border={pixelBorder.dialog} fill={pixelFill} onClick={goBack}>
      {strings.landing.back}
    </PixelButton>
  )
}

/**
 * 인기 트리에는 가장 최근 편지 묶음만 단다. 편지를 오래된 순으로 10개씩 나눴을 때의 마지막 쪽이다(10개가 안 될 수 있다).
 * 트리 보기 응답은 최근 편지부터 오므로 앞에서 그만큼 자른다. 예: 14통이면 최근 4통
 */
function latestPage<T>(newestFirst: T[], letterCount: number): T[] {
  const count = letterCount % 10 || 10
  return newestFirst.slice(0, count)
}

/**
 * 지금 인기 있는 포켓몬 트리 (F-LND-01, POL-LND-01·02, #117). 서버가 3시간 구간마다 고른 트리의 장식을 달고,
 * 그 포켓몬이 트리 바닥을 걸어 다녀 어떤 포켓몬의 트리인지 바로 보이게 한다.
 * 트리가 하나도 없으면 빈 트리만 보여 준다 (안내 문구 없음, #204)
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
    // 트리가 하나도 없으면 빈 트리만 보여 준다. 안내 문구는 두지 않는다 (2026-12-15, #204)
    return (
      <section className="flex flex-col gap-3">
        <SceneTreeIntro>
          <TreeScene
            decorations={[]}
            now={now}
            treeScale={LANDING_TREE_SCALE}
            treeAnchor={LANDING_TREE_ANCHOR}
          />
        </SceneTreeIntro>
      </section>
    )
  }

  const { pokemon } = popular
  const shiny = landingShiny('popular', pokemon.dexNo)
  return (
    // 어떤 포켓몬의 트리인지는 바닥을 걷는 포켓몬과 아래 버튼으로 알린다 (2026-12-15, 제목·편지 수 문구 삭제)
    <section className="flex flex-col gap-3" aria-label={strings.landing.popularTree(pokemon.name)}>
      <SceneTreeIntro>
        <TreeScene
          decorations={latestPage(tree?.decorations ?? [], popular.letterCount).map(
            toPublicDecoration,
          )}
          now={now}
          walker={{
            shiny,
            imageUrl: shiny ? pokemon.shinyImageUrl : pokemon.imageUrl,
            fallbackImageUrl: shiny ? pokemon.imageUrl : undefined,
            name: pokemon.name,
          }}
          treeScale={LANDING_TREE_SCALE}
          treeAnchor={LANDING_TREE_ANCHOR}
        />
      </SceneTreeIntro>
    </section>
  )
}

function LandingCountdown({
  revealAt,
  uniteCloseAt,
  now,
}: {
  revealAt: string
  uniteCloseAt: string
  now: number
}) {
  const text = strings.landing
  if (now < Date.parse(revealAt)) {
    return (
      <Countdown until={revealAt} caption={text.countdownCaption} label={text.countdownLabel} />
    )
  }
  if (now < LETTERS_CLOSE_AT) {
    return (
      <Countdown
        until={new Date(LETTERS_CLOSE_AT).toISOString()}
        caption={text.lettersCountdown}
        label={text.lettersCountdown}
      />
    )
  }
  if (now < Date.parse(uniteCloseAt)) {
    return (
      <Countdown until={uniteCloseAt} caption={text.uniteCountdown} label={text.uniteCountdown} />
    )
  }
  return (
    <Countdown
      until={SERVICE_END_AT}
      caption={text.serviceCountdown}
      label={text.serviceCountdown}
    />
  )
}
