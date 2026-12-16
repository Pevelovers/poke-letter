import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { uniteTreeQuery } from '@/api/queries'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { SentLayout } from '@/components/message/SentLayout'
import { STAMP_SLOTS } from '@/components/unite/stamp-slots'
import { UniteStamp } from '@/components/unite/UniteStamp'
import { strings } from '@/config/strings'

/** 작별 편지를 보낸 뒤. 12/25 전이면 그때 읽을 수 있다고 알려 준다 */
export function UniteSentPage() {
  const { data: tree } = useQuery(uniteTreeQuery(0))
  return (
    <SentLayout
      subtitle={strings.unite.headerSubtitle}
      dialog={strings.unite.sentDialog}
      tree={{
        slots: STAMP_SLOTS,
        ornaments: tree?.decorations.map((decoration) => ({
          key: decoration.letterId,
          node: <UniteStamp decoration={decoration} />,
        })),
      }}
    >
      <h1 className="sr-only">{strings.unite.sentTitle}</h1>
      <p className="text-muted-foreground">
        {tree?.revealed ? strings.unite.sentDescriptionRevealed : strings.unite.sentDescription}
      </p>
      <div className="flex w-full flex-col gap-2">
        <PixelActionButton asChild>
          <Link to="/unite-tree" data-track="sent_view_tree">
            {strings.unite.viewTree}
          </Link>
        </PixelActionButton>
        <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
          <Link to="/">{strings.unite.back}</Link>
        </PixelButton>
      </div>
    </SentLayout>
  )
}
