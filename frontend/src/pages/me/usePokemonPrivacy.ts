import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '@/api/client'
import { queryKeys } from '@/api/queries'
import type { MeResponse } from '@/api/types'

export function usePokemonPrivacy(me: MeResponse) {
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: (pokemonLettersPrivate: boolean) =>
      apiRequest<{ pokemonLettersPrivate: boolean }>('/me/settings', {
        method: 'PATCH',
        body: { pokemonLettersPrivate },
      }),
    onSuccess: async ({ pokemonLettersPrivate }) => {
      // withdrawalCancelled는 첫 응답에만 있으므로 /me를 다시 받지 않는다.
      await client.cancelQueries({ queryKey: queryKeys.me })
      client.setQueryData(
        queryKeys.me,
        (old: MeResponse | undefined) =>
          old && { ...old, pokemonLettersPrivate, pokemonLettersAsked: true },
      )
    },
  })
  return {
    available:
      typeof me.pokemonLettersPrivate === 'boolean' && typeof me.pokemonLettersAsked === 'boolean',
    hidden: me.pokemonLettersPrivate ?? true,
    save,
  }
}
export type PokemonPrivacy = ReturnType<typeof usePokemonPrivacy>
