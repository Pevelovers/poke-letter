import { createFileRoute } from '@tanstack/react-router'

import { PokemonSentPage } from '@/pages/pokemon/PokemonSentPage'

interface PokemonSentSearch {
  nickname?: string
  reserved?: boolean
}

export const Route = createFileRoute('/pokemon/$dexNo/sent')({
  validateSearch: (search: Record<string, unknown>): PokemonSentSearch => ({
    nickname: typeof search.nickname === 'string' ? search.nickname : undefined,
    reserved: search.reserved === true ? true : undefined,
  }),
  component: PokemonSentRoute,
})

function PokemonSentRoute() {
  const { dexNo } = Route.useParams()
  return <PokemonSentPage dexNo={Number(dexNo)} />
}
