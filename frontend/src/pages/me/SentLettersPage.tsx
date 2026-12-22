import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { useState } from 'react'

import { ApiError } from '@/api/client'
import { meQuery, myPublicLettersQuery } from '@/api/queries'
import type { MyPublicLetter } from '@/api/types'
import { LetterBody, LetterDate, LetterDialog } from '@/components/common/LetterDialog'
import { LetterSave } from '@/components/common/LetterSave'
import { PixelButton } from '@/components/common/PixelButton'
import { PixelImage } from '@/components/common/PixelImage'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { pixelFrameStyle } from '@/components/common/pixel-frame'
import { PageLayout } from '@/components/layout/PageLayout'
import { Button } from '@/components/ui/button'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'
import { formatDateTime } from '@/lib/time'

const copy = strings.sentLetters

/**
 * `/me/letters` 내가 포켓몬에게 보낸 편지 (#151, #406). 포켓몬 트리를 하나씩 찾아가지 않고 내 트리에서 바로 찾아
 * 열고 이미지로 저장한다. 최근 것부터 10통씩 넘겨 본다
 */
export function SentLettersPage() {
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<MyPublicLetter | null>(null)
  const me = useQuery(meQuery)
  const letters = useQuery({ ...myPublicLettersQuery(page), placeholderData: keepPreviousData })

  const error = me.error ?? letters.error
  if (error instanceof ApiError && error.status === 401) return <Navigate to="/login" />

  const data = letters.data
  return (
    <PageLayout plainBackground className="gap-5 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="font-game text-2xl">{copy.title}</h1>
        <p className="text-sm text-muted-foreground">{copy.description}</p>
      </div>
      {error ? (
        <p role="status">
          {error instanceof ApiError && error.code === 'NOT_REVEALED'
            ? copy.locked
            : strings.common.networkError}
        </p>
      ) : !data ? (
        <p role="status">{strings.common.loading}</p>
      ) : data.letters.length === 0 ? (
        <>
          <p>{copy.empty}</p>
          <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
            <Link to="/pokemon">{copy.browse}</Link>
          </PixelButton>
        </>
      ) : (
        <>
          <ul className="flex flex-col gap-2 text-left">
            {data.letters.map((letter) => (
              <li key={letter.letterId}>
                <button
                  type="button"
                  onClick={() => setOpen(letter)}
                  aria-label={copy.item(letter.pokemon.name, formatDateTime(letter.createdAt))}
                  className="flex w-full items-center gap-3 p-2 text-left"
                  style={pixelFrameStyle('#606768', '#FFFFFF')}
                >
                  <span className="relative size-14 shrink-0 overflow-hidden">
                    <PixelImage
                      src={letter.pokemon.imageUrl}
                      alt=""
                      width={spriteSize.pokemon.width}
                      height={spriteSize.pokemon.height}
                      scale={1}
                      smooth
                      className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-75"
                    />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-game text-base">{letter.pokemon.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatDateTime(letter.createdAt)}
                      </span>
                    </span>
                    {/* 미리보기도 글자로만 보여 준다. 줄바꿈은 두 줄 안에서 이어 붙인다 */}
                    <span className="line-clamp-2 text-sm break-words text-muted-foreground">
                      {letter.content}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {data.page.totalPages > 1 && (
            <nav aria-label={copy.title} className="flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((value) => value - 1)}
              >
                {copy.prev}
              </Button>
              <span aria-live="polite" className="text-sm">
                {copy.page(page + 1, data.page.totalPages)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page + 1 >= data.page.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                {copy.next}
              </Button>
            </nav>
          )}
        </>
      )}
      <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
        <Link to="/me">{copy.back}</Link>
      </PixelButton>
      {open && (
        <SentLetterDialog
          letter={open}
          nickname={me.data?.nickname ?? ''}
          onClose={() => setOpen(null)}
        />
      )}
    </PageLayout>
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
      onClose={onClose}
      className="items-center text-center"
      placeholder={{ title, description: title }}
    >
      <span className="relative -my-2 size-28 overflow-hidden">
        <PixelImage
          src={letter.pokemon.imageUrl}
          alt={letter.pokemon.name}
          width={spriteSize.pokemon.width}
          height={spriteSize.pokemon.height}
          scale={1}
          smooth
          className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 scale-125"
        />
      </span>
      <DialogHeader>
        <DialogTitle className="text-lg">{title}</DialogTitle>
      </DialogHeader>
      <LetterBody>{letter.content}</LetterBody>
      <LetterDate value={letter.createdAt} />
      <LetterSave
        letter={{
          kind: 'sent',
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
