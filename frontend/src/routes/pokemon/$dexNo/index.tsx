import { createFileRoute } from '@tanstack/react-router'

import { PokemonTreeViewPage } from '@/pages/pokemon/PokemonTreeViewPage'

export const Route = createFileRoute('/pokemon/$dexNo/')({
  component: PokemonTreeViewRoute,
})

function PokemonTreeViewRoute() {
  const { dexNo } = Route.useParams()
  // 숫자가 아닌 주소는 없는 포켓몬으로 본다 (서버도 404 POKEMON_NOT_FOUND)
  return <PokemonTreeViewPage key={dexNo} dexNo={/^\d+$/.test(dexNo) ? Number(dexNo) : 0} />
}
