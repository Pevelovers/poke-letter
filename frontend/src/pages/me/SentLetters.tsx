import { useInfiniteQuery } from '@tanstack/react-query'
import { Navigate } from '@tanstack/react-router'
import { useId, useState } from 'react'

import { ApiError } from '@/api/client'
import { myPublicLettersQuery } from '@/api/queries'
import type { MyPublicLetter } from '@/api/types'
import { LetterBody, LetterDate, LetterDialog } from '@/components/common/LetterDialog'
import { LetterSave } from '@/components/common/LetterSave'
import { PixelImage } from '@/components/common/PixelImage'
import { TypingDialog } from '@/components/common/TypingDialog'
import { scrollFog } from '@/lib/scroll-fog'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { formatDateTime } from '@/lib/time'

const copy = strings.sentLetters

/**
 * 내 트리의 "보낸 편지" 탭 (`/me?tab=sent`, #151, #406). 트리 자리에 내가 포켓몬에게 보낸 편지 목록을 그린다.
 * 포켓몬 트리를 하나씩 찾아가지 않고 내 트리에서 바로 찾아 열고 이미지로 저장한다. 최근 것부터 스크롤할 때마다 10통씩 더 읽는다.
 * 편지를 열면 목록은 가려질 뿐 그대로 남아 있어, 닫으면 보던 자리로 돌아온다
 */
export function SentLetters({ treeId, nickname }: { treeId: string; nickname: string }) {
  const [openId, setOpenId] = useState<number | null>(null)
  const titleId = useId()
  const query = useInfiniteQuery(myPublicLettersQuery(treeId))
  const { error, data, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = query
  if (error instanceof ApiError && error.status === 401) return <Navigate to="/login" replace />
  const locked = error instanceof ApiError && error.code === 'NOT_REVEALED'
  const letters = data?.pages.flatMap((page) => page.letters) ?? []
  const open = !locked && letters.find((letter) => letter.letterId === openId)
  const failed = !!error && !locked && !isFetchNextPageError
  const status = locked
    ? copy.locked
    : failed
      ? strings.common.networkError
      : !data
        ? strings.common.loading
        : !letters.length
          ? copy.empty
          : null

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2.5 [contain:size]">
      <div className="sent-list-paper">
        <h2
          id={titleId}
          className="border-b-2 border-dashed border-[#d9d4c4] py-1 text-center font-game text-lg"
        >
          {copy.title}
        </h2>
        {status ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <p role="status">{status}</p>
            {failed && (
              <button
                type="button"
                className="px-3 py-1 text-sm underline underline-offset-4"
                onClick={() => void query.refetch()}
              >
                {strings.common.retry}
              </button>
            )}
          </div>
        ) : (
          <div
            ref={scrollFog}
            className="scroll-fog min-h-0 flex-1 overflow-y-auto overscroll-contain [--fog-size:40px]"
            onScroll={({ currentTarget: el }) => {
              if (
                hasNextPage &&
                !isFetching &&
                !error &&
                el.scrollHeight - el.clientHeight - el.scrollTop < 96
              )
                void fetchNextPage()
            }}
          >
            <ul aria-labelledby={titleId} className="divide-y divide-dashed divide-[#d9d4c4]">
              {letters.map((letter) => (
                <li key={letter.letterId}>
                  <button
                    type="button"
                    onClick={() => setOpenId(letter.letterId)}
                    aria-label={copy.item(letter.pokemon.name, formatDateTime(letter.createdAt))}
                    className="flex w-full items-center gap-2 py-2 text-left hover:bg-black/5 focus-visible:-outline-offset-2"
                  >
                    <span className="relative size-12 shrink-0 overflow-hidden">
                      <PixelImage
                        src={letter.pokemon.imageUrl}
                        alt=""
                        width={spriteSize.pokemon.width}
                        height={spriteSize.pokemon.height}
                        scale={1}
                        smooth
                        className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-[0.65]"
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-1">
                        <span className="font-game text-base">{letter.pokemon.name}</span>
                        <time dateTime={letter.createdAt} className="text-xs text-muted-foreground">
                          {formatDateTime(letter.createdAt)}
                        </time>
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {letter.content}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {hasNextPage && (
              <button
                type="button"
                className="w-full py-3 text-center text-sm"
                disabled={isFetching}
                onClick={() => void fetchNextPage()}
              >
                {isFetching
                  ? strings.common.loading
                  : isFetchNextPageError
                    ? strings.common.retry
                    : copy.more}
              </button>
            )}
          </div>
        )}
      </div>
      <TypingDialog as="p" className="shrink-0" text={copy.description} />
      {open && (
        <SentLetterDialog letter={open} nickname={nickname} onClose={() => setOpenId(null)} />
      )}
    </div>
  )
}

/** 보낸 편지 하나. 포켓몬 트리의 내 편지 창과 같은 내용에 이미지 저장 버튼을 둔다 */
function SentLetterDialog({
  letter,
  nickname,
  onClose,
}: {
  letter: MyPublicLetter
  nickname: string
  onClose: () => void
}) {
  const title = strings.letterSave.to(letter.pokemon.name)
  return (
    <LetterDialog
      letterKey={`public:${letter.pokemon.dexNo}:${letter.letterId}`}
      onClose={onClose}
      className="items-center text-center"
    >
      <div className="letter-heading">
        <span className="relative size-14 overflow-hidden">
          <PixelImage
            src={letter.pokemon.imageUrl}
            alt={letter.pokemon.name}
            width={spriteSize.pokemon.width}
            height={spriteSize.pokemon.height}
            scale={1}
            smooth
            className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-[0.65]"
          />
        </span>
        <DialogHeader>
          <DialogTitle className="text-lg">{title}</DialogTitle>
        </DialogHeader>
      </div>
      <LetterBody>{letter.content}</LetterBody>
      <LetterDate value={letter.createdAt} />
      <LetterSave
        letter={{
          kind: 'sent',
          id: letter.letterId,
          title,
          subtitle: nickname ? strings.letterSave.from(nickname) : undefined,
          content: letter.content,
          date: letter.createdAt,
          imageUrl: letter.pokemon.imageUrl,
        }}
      />
    </LetterDialog>
  )
}
