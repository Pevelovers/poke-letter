import { createFileRoute } from '@tanstack/react-router'

import { PokemonTreeFindPage } from '@/pages/pokemon/PokemonTreeFindPage'

export const Route = createFileRoute('/pokemon/')({
  component: PokemonTreeFindPage,
})
