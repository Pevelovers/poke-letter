import { createFileRoute } from '@tanstack/react-router'

import { BallPickerPage } from '@/pages/picker/BallPickerPage'
import { publicDraftKey, useDraft, useDraftStore } from '@/stores/messageDraft'

export const Route = createFileRoute('/pokemon/$dexNo/write/ball')({
  component: PokemonBallPickerRoute,
})

/** 고른 볼은 쓰던 공용 편지에 저장하고 쓰기 화면으로 돌아간다 */
function PokemonBallPickerRoute() {
  const { dexNo } = Route.useParams()
  const navigate = Route.useNavigate()
  const key = publicDraftKey(Number(dexNo))
  const draft = useDraft(key)
  const update = useDraftStore((state) => state.update)
  const back = () => void navigate({ to: '..' })

  return (
    <BallPickerPage
      selectedId={draft.ballId}
      onSelect={(ball) => {
        update(key, { ballId: ball.ballId })
        back()
      }}
      onBack={back}
    />
  )
}
