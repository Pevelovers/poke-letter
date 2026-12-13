import { createFileRoute } from '@tanstack/react-router'

import { PokemonWritePage } from '@/pages/pokemon/PokemonWritePage'

export const Route = createFileRoute('/pokemon/$dexNo/write/')({
  component: PokemonWriteRoute,
})

function PokemonWriteRoute() {
  const { dexNo } = Route.useParams()
  return <PokemonWritePage dexNo={/^\d+$/.test(dexNo) ? Number(dexNo) : 0} />
}
