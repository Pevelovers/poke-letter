import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { configQuery, meQuery, reportUniteLetter, uniteTreeQuery } from '@/api/queries'
import { Countdown } from '@/components/common/Countdown'
import { PixelActionButton } from '@/components/common/PixelActionButton'
import { RevealBadge } from '@/components/common/RevealBadge'
import { PageLayout } from '@/components/layout/PageLayout'
import { LockedLetterDialog } from '@/components/pokemon/LockedLetterDialog'
import { DecorationPager } from '@/components/tree/DecorationPager'
import { UniteLetterDialog } from '@/components/unite/UniteLetterDialog'
import { UniteStamp } from '@/components/unite/UniteStamp'
import { strings } from '@/config/strings'
import { useNow } from '@/hooks/useNow'
import { useRevealRefetch } from '@/hooks/useRevealRefetch'

/** 마감일을 "2027년 3월 23일"처럼 서울 기준으로 보여 준다 */
function formatCloseDate(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(iso))
}

/**
 * `/unite-tree` 유나이트 작별 트리 보기 (US-17). 트리는 하나이고 로그인 없이 누구나 본다.
 * 장식은 주력 포켓몬 얼굴 우표다. 공개 전에는 닉네임과 우표만 보이고, 공개 후 누르면 편지를 연다
 */
export function UniteTreePage() {
  const [page, setPage] = useState(0)
  const [openLetter, setOpenLetter] = useState<{ letterId: number; nickname: string } | null>(null)
  const now = useNow()
  const { data: config } = useQuery(configQuery)
  const tree = useQuery({ ...uniteTreeQuery(page), placeholderData: keepPreviousData })
  useRevealRefetch(config?.revealAt, tree.data?.revealed)
  // 신고는 로그인한 회원만 한다. 비로그인이면 401이라 로그인 안내로 이어진다 (POL-RPT-01)
  const me = useQuery(meQuery)
  const loggedIn = me.isSuccess
  const data = tree.data

  return (
    <PageLayout className="gap-5" subtitle={strings.unite.headerSubtitle}>
      {tree.isPending && <p className="py-20 text-center">{strings.common.loading}</p>}
      {tree.isError && !data && <p className="py-20 text-center">{strings.common.networkError}</p>}
      {data && (
        <>
          <section className="flex flex-col items-center gap-2 text-center">
            <h1 className="text-2xl">{strings.unite.title}</h1>
            <p className="text-sm text-muted-foreground">{strings.unite.description}</p>
            {config && (
              <RevealBadge revealAt={config.revealAt} revealed={data.revealed} now={now} />
            )}
            <p className="text-sm text-muted-foreground">
              {strings.unite.letterCount(data.letterCount)}
            </p>
          </section>

          {data.decorations.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">{strings.unite.empty}</p>
          ) : (
            <ul className="grid grid-cols-4 gap-x-2 gap-y-4">
              {data.decorations.map((decoration) => (
                <li key={decoration.letterId} className="flex justify-center">
                  <UniteStamp
                    decoration={decoration}
                    onClick={() =>
                      setOpenLetter({
                        letterId: decoration.letterId,
                        nickname: decoration.nickname,
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          <DecorationPager page={data.page} onPageChange={setPage} />

          {data.acceptingLetters ? (
            <div>
              <Countdown
                until={data.closeAt}
                caption={strings.unite.countdownCaption}
                label={strings.unite.countdownLabel}
              />
              <PixelActionButton asChild>
                <Link to="/unite-tree/write">{strings.unite.write}</Link>
              </PixelActionButton>
            </div>
          ) : (
            <p role="status" className="rounded-xl bg-muted py-4 text-center text-sm">
              {strings.unite.closed(formatCloseDate(data.closeAt))}
            </p>
          )}

          {openLetter &&
            (data.revealed ? (
              <UniteLetterDialog
                letterId={openLetter.letterId}
                loggedIn={loggedIn}
                onClose={() => setOpenLetter(null)}
              />
            ) : (
              <LockedLetterDialog
                nickname={openLetter.nickname}
                report={() => reportUniteLetter(openLetter.letterId)}
                loggedIn={loggedIn}
                returnTo="/unite-tree"
                onClose={() => setOpenLetter(null)}
              />
            ))}
        </>
      )}
    </PageLayout>
  )
}
