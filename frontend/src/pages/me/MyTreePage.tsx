import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from '@tanstack/react-router'
import { useEffect, useId, useState } from 'react'

import { ApiError } from '@/api/client'
import { configQuery, meQuery, treeQuery } from '@/api/queries'
import type { Decoration, MeResponse, ReplyDecoration } from '@/api/types'
import { LogoutButton } from '@/components/auth/LogoutButton'
import { PokemonPrivacyDialog } from '@/pages/me/PokemonPrivacy'
import { usePokemonPrivacy } from '@/pages/me/usePokemonPrivacy'
import { TreeSettings } from '@/pages/me/TreeSettings'
import { WithdrawButton } from '@/components/auth/WithdrawButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { setLastLoginProvider } from '@/lib/last-login-provider'
import { takeReturnTo } from '@/lib/return-to'
import { LockedMessageDialog } from '@/components/tree/LockedMessageDialog'
import { MessageDialog } from '@/components/tree/MessageDialog'
import { ReplyDialog } from '@/components/tree/ReplyDialog'
import { ShareButton } from '@/components/tree/ShareButton'
import { CompanionTreeScene } from '@/components/tree/CompanionTreeScene'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { LETTERS_CLOSE_AT } from '@/config/season'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'
import { pickCompanions, rerollCompanions } from '@/lib/companions'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'

import { CreateTreeForm } from './CreateTreeForm'
import { SentLetters } from './SentLetters'

/** `/me` 내 트리. 트리가 없으면 만들기, 있으면 트리와 공유 버튼. 트리 생성 후 관리 창에서 탈퇴 (US-01, US-02, US-04, US-10) */
export function MyTreePage({ tab }: { tab?: 'sent' }) {
  const now = useNow()
  const me = useQuery(meQuery)
  const provider = me.data?.provider
  // 1/31 이후에는 트리를 만들 수 없다 (F-OPS-10). 계정만 있고 트리가 없는 사람이 입력을 다 하고서야 거절당하지 않게,
  // 처음부터 장면 대화상자에 안내하고 입력 칸을 숨긴다. 열어 둔 사이 마감돼 서버가 거절해도 같게 보여 준다
  const [rejectedByServer, setRejectedByServer] = useState(false)
  const creationClosed = rejectedByServer || now.getTime() >= LETTERS_CLOSE_AT

  // 로그인에 성공한 제공자를 기억해 다음 로그인 화면에서 "~로 계속하기"로 보여 준다
  useEffect(() => {
    if (provider) setLastLoginProvider(provider)
  }, [provider])

  // 다른 화면(포켓몬에게 편지 쓰기)에서 로그인하러 왔으면, 닉네임(트리)이 생긴 뒤 그 화면으로 돌려보낸다 (US-14)
  const navigate = useNavigate()
  const hasNickname = Boolean(me.data?.nickname)
  useEffect(() => {
    if (!hasNickname) return
    const returnTo = takeReturnTo()
    if (returnTo) void navigate({ to: returnTo, replace: true })
  }, [hasNickname, navigate])

  if (me.error instanceof ApiError && me.error.status === 401) {
    return <Navigate to="/login" />
  }

  // 트리가 있으면 랜딩과 같은 장면(배경 + 트리) 화면이다. 없으면 닉네임 입력 화면이다
  if (me.data?.tree) {
    return <MyTree me={me.data} tree={me.data.tree} tab={tab} />
  }

  return (
    <PageLayout
      headerRight={<LogoutButton />}
      className="gap-5"
      // 트리를 만들기 전에는 빈 트리와 대화상자를 장면에 두고, 입력과 버튼은 그 아래에 둔다
      sceneZoom={Boolean(me.data)}
      sceneBottomInset={me.data && SCENE_DIALOG_INSET}
      scene={
        me.data && (
          <div className="flex flex-col gap-3">
            <FittedTreeScene decorations={[]} now={now} />
            <TypingDialog
              className="relative z-40"
              text={creationClosed ? strings.me.treeCreationClosed : strings.me.createDialog}
            />
          </div>
        )
      }
    >
      {me.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {me.isError && <p className="py-20 text-center">{strings.common.networkError}</p>}
      {me.data && (
        <>
          <WithdrawalCancelledNotice show={me.data.withdrawalCancelled} />
          {/* 로그아웃(헤더)과 탈퇴는 마감 뒤에도 둔다 */}
          {!creationClosed && <CreateTreeForm onClosed={() => setRejectedByServer(true)} />}
          <WithdrawButton />
        </>
      )}
    </PageLayout>
  )
}

/** 탈퇴 신청이 취소됐다는 안내 (로그인 뒤 처음 한 번) */
function WithdrawalCancelledNotice({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <p role="status" className="rounded-xl bg-muted px-4 py-3 text-center text-sm">
      {strings.me.withdraw.cancelledNotice}
    </p>
  )
}

/** 한 쪽에 다는 장식 수 (POL-TRE-04) */
const PAGE_SIZE = 10

/** 답장 장식은 도감 번호를 음수로 바꾼 번호를 써서 친구 메시지 번호와 겹치지 않게 한다 */
function toReplyDecoration(reply: ReplyDecoration): Decoration {
  return {
    messageId: -reply.dexNo,
    nickname: reply.pokemon.name,
    ball: reply.ball,
    shiny: false,
    character: null,
    createdAt: reply.repliedAt,
    unreadReply: !reply.opened,
  }
}

/** 내 트리의 편지 탭. 보낸 편지는 주소(`?tab=sent`)에 남겨 새로고침해도 그 탭이다 */
type LetterKind = 'friends' | 'replies' | 'sent'

function LetterToggle({
  selected,
  unread,
  onSelect,
}: {
  selected: LetterKind
  unread: boolean
  onSelect: (kind: LetterKind) => void
}) {
  const unreadId = useId()
  return (
    <div role="group" aria-label="편지 종류" className="grid grid-cols-3 gap-2">
      {(['friends', 'replies', 'sent'] as const).map((kind) => {
        const active = kind === selected
        const showDot = kind === 'replies' && unread
        return (
          // 버튼은 도트 모서리를 clip-path로 자르므로, 새 답장 점은 버튼 밖(옆)에 두고 모서리에 걸친다
          <div key={kind} className="relative">
            <PixelButton
              type="button"
              aria-label={strings.reply[kind]}
              aria-pressed={active}
              aria-describedby={showDot ? unreadId : undefined}
              className="h-11 focus-visible:underline focus-visible:underline-offset-4"
              border={active ? pixelBorder.green : pixelBorder.dialog}
              fill={active ? undefined : pixelFill}
              onClick={() => onSelect(kind)}
            >
              {strings.reply[kind]}
              {showDot && (
                <span className="sr-only" id={unreadId}>
                  {strings.reply.unread}
                </span>
              )}
            </PixelButton>
            {/*
              탭이 셋이라 좁은 화면에서는 글자 옆에 자리가 없어 버튼 오른쪽 위 모서리 바깥에 둔다.
              버튼 모서리 계단(3px)과 점의 도트(2px) 크기가 달라 겹치면 초록 조각이 남으므로, 계단에 닿지 않게
              버튼 상자 오른쪽 위 꼭짓점에서 위로 8px, 오른쪽으로 6px 내보낸다
            */}
            {showDot && (
              <svg
                aria-hidden
                className="pointer-events-none absolute -top-2 -right-1.5 size-3.5"
                viewBox="0 0 7 7"
                shapeRendering="crispEdges"
              >
                <path className="fill-background" d="M2 0h3v1h1v1h1v3H6v1H5v1H2V6H1V5H0V2h1V1h1z" />
                <path className="fill-destructive" d="M2 1h3v1h1v3H5v1H2V5H1V2h1z" />
              </svg>
            )}
          </div>
        )
      })}
    </div>
  )
}

function MyTree({
  me,
  tree,
  tab,
}: {
  me: MeResponse
  tree: NonNullable<MeResponse['tree']>
  tab?: 'sent'
}) {
  const navigate = useNavigate({ from: '/me' })
  const [selected, setSelected] = useState<Exclude<LetterKind, 'sent'> | null>(null)
  const [friendPage, setFriendPage] = useState(0)
  const [replyPage, setReplyPage] = useState(0)
  const privacy = usePokemonPrivacy(me)
  const [prompt, setPrompt] = useState<{ name: string; dexNo: number } | null>(null)
  const [openReply, setOpenReply] = useState<ReplyDecoration | null>(null)
  const [openMessage, setOpenMessage] = useState<{ messageId: number; nickname: string } | null>(
    null,
  )
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  // 답장은 페이지와 상관없이 전부 온다. 첫 페이지 응답에서 읽는다
  const { data: first } = useQuery(treeQuery(tree.treeId, 0))
  const revealed = first?.revealed ?? false
  const replies = revealed ? (first?.replies ?? []) : []
  const hasUnread = replies.some((reply) => reply.ready === true && reply.opened === false)
  // 답장은 내가 편지를 보낸 포켓몬마다 하나라, 답장이 있을 때(공개 후 포켓몬에게 편지를 보냈을 때)만
  // 답장·보낸 편지 탭이 있다. 그 전에 `?tab=sent`로 와도 친구 편지 트리를 보여 준다
  const kind: LetterKind =
    replies.length === 0
      ? 'friends'
      : tab === 'sent'
        ? 'sent'
        : (selected ?? (hasUnread ? 'replies' : 'friends'))
  const showingReplies = kind === 'replies'
  const showingSent = kind === 'sent'
  const totalPages = showingReplies
    ? Math.ceil(replies.length / PAGE_SIZE)
    : (first?.page?.totalPages ?? 1)
  const page = Math.min(showingReplies ? replyPage : friendPage, Math.max(0, totalPages - 1))
  const { data } = useQuery({
    ...treeQuery(tree.treeId, showingReplies ? 0 : page),
    placeholderData: keepPreviousData,
    enabled: kind === 'friends',
  })
  // 남은 시간이 0이 되면 서버에 다시 묻고, 서버가 공개했을 때만 연다 (POL-RVL-04)
  useRevealRefetch(config?.revealAt, first?.revealed)
  const decorations = showingReplies
    ? replies.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(toReplyDecoration)
    : (data?.decorations ?? [])
  const source = first?.companions
  const canPull = revealed && config?.characterPack === 'pokemon' && !!source?.length
  const [draw, setDraw] = useState<{
    source: typeof source
    walkers: ReturnType<typeof pickCompanions>
    round: number
  } | null>(null)
  const companions =
    canPull && draw?.source === source
      ? draw.walkers
      : pickCompanions(tree.treeId, source, config?.characterPack)

  function redraw() {
    if (!canPull) return
    const walkers = rerollCompanions(tree.treeId, source)
    setDraw({ source, walkers, round: (draw?.round ?? 0) + 1 })
  }

  return (
    <PageLayout
      headerRight={<LogoutButton />}
      subtitle={strings.common.treeSubtitle(tree.ownerNickname)}
      className="gap-5"
      // 랜딩과 같은 높이의 장면에 트리를 넣고, 들어올 때 배경을 트리 크기만큼 확대한다 (#234).
      // 제공자 표시·제목·디데이·장식 수는 두지 않는다. 화면 읽기용 제목만 남긴다
      sceneZoom
      // 트리 장면 아래에는 대화상자가 늘 있어 그만큼 배경을 늘린다. 보낸 편지 탭은 전과 같다
      sceneBottomInset={!showingSent || companions.length ? SCENE_DIALOG_INSET : undefined}
      scene={
        showingSent ? (
          <SentLetters treeId={tree.treeId} nickname={tree.ownerNickname} />
        ) : (
          <CompanionTreeScene
            defaultText={canPull ? strings.me.pullHint : strings.landing.headline}
            onPull={canPull ? redraw : undefined}
            companionRound={draw?.round}
            decorations={decorations}
            // 답장을 연 포켓몬이 트리 옆을 걷는다 (POL-CMP-08)
            companions={companions}
            now={now}
            pager={
              first && {
                page: {
                  number: page,
                  size: PAGE_SIZE,
                  totalPages,
                },
                onPageChange: showingReplies ? setReplyPage : setFriendPage,
              }
            }
            // 답장(음수 번호)은 공개 후에만 있고 열기만 한다 (US-15). 친구 메시지는 공개 전에도 눌러
            // 닉네임만 보고 지울 수 있고, 공개 후에는 내용을 읽는다 (US-06, POL-MSG-06)
            onDecorationClick={(decoration) => {
              if (decoration.messageId < 0) {
                // 마지막 새 답장을 열어도 목록 갱신으로 친구 편지 쪽으로 넘어가지 않는다.
                setSelected('replies')
                setOpenReply(replies.find((item) => item.dexNo === -decoration.messageId) ?? null)
              } else {
                setOpenMessage({ messageId: decoration.messageId, nickname: decoration.nickname })
              }
            }}
          />
        )
      }
    >
      <h1 className="sr-only">{strings.common.treeTitle(tree.ownerNickname)}</h1>
      <WithdrawalCancelledNotice show={me.withdrawalCancelled} />

      {replies.length > 0 && (
        <div className="flex flex-col gap-3">
          <LetterToggle
            selected={kind}
            unread={hasUnread}
            onSelect={(next) => {
              setOpenMessage(null)
              setOpenReply(null)
              if (next !== 'sent') setSelected(next)
              // 탭을 바꿔도 방문 기록은 쌓지 않는다. 뒤로 가면 내 트리에 오기 전 화면이다
              void navigate({
                search: (prev) => ({ ...prev, tab: next === 'sent' ? 'sent' : undefined }),
                replace: true,
              })
            }}
          />
        </div>
      )}
      {first?.messageCount === 0 && kind === 'friends' && (
        <p className="text-center text-sm text-muted-foreground">{strings.me.emptyTree}</p>
      )}

      {kind === 'friends' && revealed && (first?.messageCount ?? 0) > 0 && (
        <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
          <Link to="/me/collection">{strings.collection.open}</Link>
        </PixelButton>
      )}
      {(showingReplies || showingSent) && (
        <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
          <Link to="/pokemon">{strings.reply.browse}</Link>
        </PixelButton>
      )}

      <ShareButton
        path={`/t/${tree.treeId}`}
        title={strings.me.shareTitle(strings.common.treeTitle(tree.ownerNickname))}
        targetType="friend"
      />

      {openMessage &&
        (revealed ? (
          <MessageDialog
            treeId={tree.treeId}
            messageId={openMessage.messageId}
            onClose={() => setOpenMessage(null)}
            // 지운 뒤 없어진 쪽에 머물지 않게 첫 쪽으로 간다
            onDeleted={() => setFriendPage(0)}
          />
        ) : (
          <LockedMessageDialog
            treeId={tree.treeId}
            messageId={openMessage.messageId}
            nickname={openMessage.nickname}
            onClose={() => setOpenMessage(null)}
            onDeleted={() => setFriendPage(0)}
          />
        ))}
      {openReply !== null && (
        <ReplyDialog
          treeId={tree.treeId}
          decoration={openReply}
          onClose={(name) => {
            setOpenReply(null)
            if (
              name &&
              revealed &&
              privacy.available &&
              me.pokemonLettersAsked === false &&
              !privacy.save.isPending
            ) {
              privacy.save.reset()
              setPrompt({ name, dexNo: openReply.dexNo })
            }
          }}
        />
      )}

      {prompt && revealed && (
        <PokemonPrivacyDialog
          pokemon={prompt}
          save={privacy.save}
          onClose={() => setPrompt(null)}
        />
      )}
      <TreeSettings
        privacy={privacy}
        revealed={revealed}
        treeId={tree.treeId}
        hidden={first?.hideMessageCount}
      />
    </PageLayout>
  )
}
