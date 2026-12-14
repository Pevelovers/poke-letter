import { createFileRoute } from '@tanstack/react-router'

import { UnitePickerPage } from '@/pages/unite/UnitePickerPage'
import { useUniteDraftStore } from '@/stores/uniteDraft'

export const Route = createFileRoute('/unite-tree/write/pokemon')({
  component: UnitePickerRoute,
})

/** 고른 포켓몬은 작성 중인 편지에 저장하고 작성 화면으로 돌아간다 */
function UnitePickerRoute() {
  const navigate = Route.useNavigate()
  const selectedId = useUniteDraftStore((state) => state.draft.uniteCharacterId)
  const update = useUniteDraftStore((state) => state.update)
  const back = () => void navigate({ to: '..' })

  return (
    <UnitePickerPage
      selectedId={selectedId}
      onSelect={(character) => {
        update({ uniteCharacterId: character.uniteCharacterId })
        back()
      }}
      onBack={back}
    />
  )
}
