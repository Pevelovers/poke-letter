import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { meQuery, treeQuery } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { SentLayout } from '@/components/message/SentLayout'
import { strings } from '@/config/strings'

interface SentPageProps {
  treeId: string
  /** 직접 고른 포켓몬 이름. 랜덤이면 없음 */
  pokemon?: string
  shiny?: boolean
}

/** 전송 완료 (F-MSG-05, F-MSG-10). 다음 트리 주인을 만드는 입구다 (US-03a) */
export function SentPage({ treeId, pokemon, shiny = false }: SentPageProps) {
  const { data: tree } = useQuery(treeQuery(treeId, 0))
  // 작성자는 보통 로그인하지 않았으므로 실패(401)해도 조용히 넘어간다
  const { data: me } = useQuery(meQuery)

  return (
    <SentLayout
      subtitle={tree ? strings.common.treeSubtitle(tree.ownerNickname) : ''}
      dialog={tree ? strings.sent.dialog(tree.ownerNickname) : ''}
      tree={{ decorations: tree?.decorations }}
    >
      <h1 className="sr-only">
        {pokemon
          ? strings.sent.chosen(shiny ? strings.picker.shinyName(pokemon) : pokemon)
          : strings.sent.done}
      </h1>
      {tree && (
        <p className="text-muted-foreground">
          {tree.revealed ? strings.sent.readable : strings.sent.description}
        </p>
      )}

      <div className="flex w-full flex-col gap-2">
        {/* 편지를 다 쓴 때가 내 트리를 권하기 가장 좋아, 내 트리 버튼을 위에 빨간색으로 둔다 */}
        <PixelActionButton asChild>
          {me?.tree ? (
            <Link to="/me" data-track="sent_view_mine">
              {strings.sent.viewMine}
            </Link>
          ) : (
            <Link to={me ? '/me' : '/login'} data-track="sent_create_mine">
              {strings.sent.createMine}
            </Link>
          )}
        </PixelActionButton>
        <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
          <Link to="/t/$treeId" params={{ treeId }} data-track="sent_view_tree">
            {tree ? strings.sent.backToOwnerTree(tree.ownerNickname) : strings.sent.backToTree}
          </Link>
        </PixelButton>
      </div>
    </SentLayout>
  )
}
