import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '@/api/client'
import { queryKeys } from '@/api/queries'
import type { MeResponse } from '@/api/types'
import { track } from '@/lib/analytics'

type PrivacyChoice =
  | { place: 'prompt'; pick: 'public' | 'private' | 'dismiss' }
  | { place: 'settings'; pick: 'public' | 'private' }

export function usePokemonPrivacy(me: MeResponse) {
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: ({ pick }: PrivacyChoice) =>
      apiRequest<{ pokemonLettersPrivate: boolean }>('/me/settings', {
        method: 'PATCH',
        body: { pokemonLettersPrivate: pick !== 'public' },
      }),
    onSuccess: async ({ pokemonLettersPrivate }, { place, pick }) => {
      track('privacy_change', { place, pick })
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
