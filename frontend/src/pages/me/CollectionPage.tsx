import { useQuery } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { z } from 'zod'

import { ApiError, apiRequest } from '@/api/client'
import { meQuery, queryKeys } from '@/api/queries'
import { PixelButton } from '@/components/common/PixelButton'
import { PixelImage } from '@/components/common/PixelImage'
import { Sparkle } from '@/components/common/Sparkle'
import { pixelFrameStyle } from '@/components/common/pixel-frame'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'
import { PageLayout } from '@/components/layout/PageLayout'
import { strings } from '@/config/strings'
import { spriteSize } from '@/config/assets'

const copy = strings.collection
const collection = z.object({
  items: z.array(
    z.object({
      character: z.object({ characterId: z.number(), name: z.string(), imageUrl: z.string() }),
      shiny: z.boolean(),
      times: z.number(),
      senders: z.array(z.string()),
    }),
  ),
})

export function CollectionPage() {
  const me = useQuery(meQuery)
  const treeId = me.data?.tree?.treeId
  const result = useQuery({
    queryKey: [...queryKeys.treeRoot, treeId, 'collection'],
    enabled: !!treeId,
    retry: false,
    staleTime: 0,
    queryFn: async () => collection.parse(await apiRequest(`/trees/${treeId}/collection`)),
  })

  const error = me.error ?? result.error
  if (error instanceof ApiError && error.status === 401) return <Navigate to="/login" />
  if (me.isSuccess && !treeId) return <Navigate to="/me" />

  return (
    <PageLayout plainBackground className="gap-5 text-center">
      <h1 className="font-game text-2xl">{copy.title}</h1>
      {error ? (
        <p role="status">
          {error instanceof ApiError && error.code === 'NOT_REVEALED'
            ? copy.locked
            : strings.common.networkError}
        </p>
      ) : !result.data ? (
        <p role="status">{strings.common.loading}</p>
      ) : result.data.items.length === 0 ? (
        <p>{copy.empty}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {result.data.items.map(({ character, shiny, senders }) => {
            const name = shiny ? strings.picker.shinyName(character.name) : character.name
            return (
              <li
                key={`${character.characterId}-${shiny}`}
                className="flex flex-col items-center p-2 text-sm break-words"
                style={pixelFrameStyle('#606768', '#FFFFFF')}
              >
                <Sparkle
                  spriteSrc={character.imageUrl}
                  active={shiny}
                  className="max-w-full"
                  compact
                >
                  <PixelImage
                    src={character.imageUrl}
                    alt=""
                    {...spriteSize.pokemon}
                    scale={1}
                    className="h-auto max-w-full"
                  />
                </Sparkle>
                <span>{name}</span>
                <span className="text-muted-foreground">{senders.join(', ')}</span>
              </li>
            )
          })}
        </ul>
      )}
      <PixelButton asChild border={pixelBorder.dialog} fill={pixelFill}>
        <Link to="/me">{copy.back}</Link>
      </PixelButton>
    </PageLayout>
  )
}
