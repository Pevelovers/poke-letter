import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Navigate, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { ApiError } from '@/api/client'
import { configQuery, meQuery, treeQuery } from '@/api/queries'
import type { Decoration, MeResponse, ReplyDecoration } from '@/api/types'
import { LogoutButton } from '@/components/auth/LogoutButton'
import { PokemonPrivacyDialog } from '@/pages/me/PokemonPrivacy'
import { usePokemonPrivacy } from '@/pages/me/usePokemonPrivacy'
import { TreeSettings } from '@/pages/me/TreeSettings'
import { WithdrawButton } from '@/components/auth/WithdrawButton'
import { TypingDialog } from '@/components/common/TypingDialog'
import { PageLayout } from '@/components/layout/PageLayout'
import { setLastLoginProvider } from '@/lib/last-login-provider'
import { takeReturnTo } from '@/lib/return-to'
import { LockedMessageDialog } from '@/components/tree/LockedMessageDialog'
import { MessageDialog } from '@/components/tree/MessageDialog'
import { ReplyDialog } from '@/components/tree/ReplyDialog'
import { ShareButton } from '@/components/tree/ShareButton'
import { FittedTreeScene } from '@/components/tree/FittedTreeScene'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'
import { SCENE_DIALOG_INSET } from '@/lib/tree-geometry'

import { CreateTreeForm } from './CreateTreeForm'

/** `/me` 내 트리. 트리가 없으면 만들기, 있으면 트리와 공유 버튼. 트리 생성 후 관리 창에서 탈퇴 (US-01, US-02, US-04, US-10) */
export function MyTreePage() {
  const now = useNow()
  const me = useQuery(meQuery)
  const provider = me.data?.provider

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
    return <MyTree me={me.data} tree={me.data.tree} />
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
            <TypingDialog className="relative z-40" text={strings.me.createDialog} />
          </div>
        )
      }
    >
      {me.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {me.isError && <p className="py-20 text-center">{strings.common.networkError}</p>}
      {me.data && (
        <>
          <WithdrawalCancelledNotice show={me.data.withdrawalCancelled} />
          <CreateTreeForm />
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

/**
 * 내 트리. 공개 후에는 포켓몬 답장(US-15)을 친구 메시지와 같은 볼 모양으로 단다.
 * 배치 규칙 (#114): 답장을 앞쪽 페이지에 10개씩 먼저 달고, 그 뒤 페이지부터 친구 메시지를 10개씩 단다.
 * 답장은 12/25에 한꺼번에 오는 새 소식이라 첫 화면에 보이게 한다. 공개 전에는 답장이 없어 지금과 같다
 */
function MyTree({ me, tree }: { me: MeResponse; tree: NonNullable<MeResponse['tree']> }) {
  const [page, setPage] = useState(0)
  const privacy = usePokemonPrivacy(me)
  const [prompt, setPrompt] = useState<{ name: string; dexNo: number } | null>(null)
  const [openDexNo, setOpenDexNo] = useState<number | null>(null)
  const [openMessage, setOpenMessage] = useState<{ messageId: number; nickname: string } | null>(
    null,
  )
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  // 답장은 페이지와 상관없이 전부 온다. 첫 페이지 응답에서 읽는다
  const { data: first } = useQuery(treeQuery(tree.treeId, 0))
  const replies = first?.replies ?? []
  const replyPages = Math.ceil(replies.length / PAGE_SIZE)
  const messageCount = first?.messageCount ?? tree.messageCount
  const messagePages = messageCount > 0 ? (first?.page?.totalPages ?? 1) : 0
  const onReplyPage = page < replyPages
  const { data } = useQuery({
    ...treeQuery(tree.treeId, Math.max(0, page - replyPages)),
    placeholderData: keepPreviousData,
    enabled: !onReplyPage,
  })
  const revealed = first?.revealed ?? false
  // 남은 시간이 0이 되면 서버에 다시 묻고, 서버가 공개했을 때만 연다 (POL-RVL-04)
  useRevealRefetch(config?.revealAt, first?.revealed)
  const decorations = onReplyPage
    ? replies.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(toReplyDecoration)
    : (data?.decorations ?? [])

  return (
    <PageLayout
      headerRight={<LogoutButton />}
      subtitle={strings.common.treeSubtitle(tree.ownerNickname)}
      className="gap-5"
      // 랜딩과 같은 높이의 장면에 트리를 넣고, 들어올 때 배경을 트리 크기만큼 확대한다 (#234).
      // 제공자 표시·제목·디데이·장식 수는 두지 않는다. 화면 읽기용 제목만 남긴다
      sceneZoom
      scene={
        <FittedTreeScene
          decorations={decorations}
          now={now}
          pager={
            first && {
              page: {
                number: page,
                size: PAGE_SIZE,
                totalPages: Math.max(1, replyPages + messagePages),
              },
              onPageChange: setPage,
            }
          }
          // 답장(음수 번호)은 공개 후에만 있고 열기만 한다 (US-15). 친구 메시지는 공개 전에도 눌러
          // 닉네임만 보고 지울 수 있고, 공개 후에는 내용을 읽는다 (US-06, POL-MSG-06)
          onDecorationClick={(decoration) =>
            decoration.messageId < 0
              ? setOpenDexNo(-decoration.messageId)
              : setOpenMessage({ messageId: decoration.messageId, nickname: decoration.nickname })
          }
        />
      }
    >
      <h1 className="sr-only">{strings.common.treeTitle(tree.ownerNickname)}</h1>
      <WithdrawalCancelledNotice show={me.withdrawalCancelled} />

      {replies.length > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          {strings.reply.repliesHint(replies.length)}
        </p>
      )}
      {first && messageCount === 0 && replies.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">{strings.me.emptyTree}</p>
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
            onDeleted={() => setPage(0)}
          />
        ) : (
          <LockedMessageDialog
            treeId={tree.treeId}
            messageId={openMessage.messageId}
            nickname={openMessage.nickname}
            onClose={() => setOpenMessage(null)}
            onDeleted={() => setPage(0)}
          />
        ))}
      {openDexNo !== null && (
        <ReplyDialog
          treeId={tree.treeId}
          dexNo={openDexNo}
          onClose={(name) => {
            setOpenDexNo(null)
            if (
              name &&
              revealed &&
              privacy.available &&
              me.pokemonLettersAsked === false &&
              !privacy.save.isPending
            ) {
              privacy.save.reset()
              setPrompt({ name, dexNo: openDexNo })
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
