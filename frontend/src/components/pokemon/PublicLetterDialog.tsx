import { useQuery } from '@tanstack/react-query'

import { ApiError } from '@/api/client'
import { LockedLetterDialog } from '@/components/pokemon/LockedLetterDialog'
import { useTrackOnce } from '@/hooks/useTrackOnce'
import { publicLetterQuery, reportPublicLetter } from '@/api/queries'
import { LetterSave } from '@/components/common/LetterSave'
import { PixelImage } from '@/components/common/PixelImage'
import { ReportButton } from '@/components/report/ReportButton'
import { LetterBody, LetterDate, LetterDialog } from '@/components/common/LetterDialog'
import { DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { spriteSize } from '@/config/assets'
import { strings } from '@/config/strings'

interface PublicLetterDialogProps {
  /** 받는 포켓몬. 내 편지를 이미지로 저장할 때 제목과 그림에 쓴다 (#151) */
  pokemon: { name: string; imageUrl: string }
  dexNo: number
  letterId: number
  nickname: string
  mine?: boolean
  locked?: boolean
  returnTo: string
  loggedIn: boolean
  onClose: () => void
}

/** 공개 후 공용 트리의 장식을 눌러 편지 하나를 연다 (US-16, 명세 6장 "편지 열기") */
export function PublicLetterDialog({
  pokemon,
  dexNo,
  letterId,
  nickname,
  mine,
  locked,
  returnTo,
  loggedIn,
  onClose,
}: PublicLetterDialogProps) {
  const letter = useQuery({
    ...publicLetterQuery(dexNo, letterId, loggedIn && !!mine),
    enabled: !locked,
  })
  useTrackOnce('reveal_open', { letter_kind: 'public' }, letter.isSuccess)

  if (locked || (letter.error instanceof ApiError && letter.error.code === 'LETTER_PRIVATE')) {
    return (
      <LockedLetterDialog
        privateLetter
        nickname={nickname}
        report={() => reportPublicLetter(letterId)}
        loggedIn={loggedIn}
        returnTo={returnTo}
        onClose={onClose}
      />
    )
  }

  const reportButton = (
    <ReportButton
      report={() => reportPublicLetter(letterId)}
      loggedIn={loggedIn}
      returnTo={`/pokemon/${dexNo}`}
    />
  )
  return (
    <LetterDialog
      letterKey={`public:${dexNo}:${letterId}`}
      onClose={onClose}
      error={letter.isError ? strings.pokemonTree.letterLoadFailed : undefined}
    >
      {letter.data && !letter.isFetching && !letter.isError && (
        <>
          <div className="letter-heading">
            <DialogHeader className="flex-row items-center gap-2">
              <PixelImage
                src={letter.data.ball.imageUrl}
                alt={letter.data.ball.name}
                width={spriteSize.ball.width}
                height={spriteSize.ball.height}
                scale={2}
              />
              <DialogTitle className="text-lg">
                {letter.data.mine && (
                  <span aria-hidden className="mr-1 text-primary">
                    ★
                  </span>
                )}
                {strings.pokemonTree.letterFrom(letter.data.nickname)}
              </DialogTitle>
            </DialogHeader>
          </div>
          <LetterBody>{letter.data.content}</LetterBody>
          <LetterDate value={letter.data.createdAt} />
          {/* 이미지 저장은 내가 쓴 편지만 (#151). 다른 사람이 공개한 편지는 저장 버튼 없이 신고만 둔다 */}
          {letter.data.mine ? (
            <LetterSave
              letter={{
                kind: 'sent',
                id: letterId,
                title: strings.letterSave.to(pokemon.name),
                subtitle: strings.letterSave.from(letter.data.nickname),
                content: letter.data.content,
                date: letter.data.createdAt,
                imageUrl: pokemon.imageUrl,
              }}
            />
          ) : (
            reportButton
          )}
        </>
      )}
    </LetterDialog>
  )
}
