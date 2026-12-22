import type { AppConfigResponse, Companion } from '@/api/types'
import { assets } from '@/config/assets'
import { strings } from '@/config/strings'

/** 트리 옆에 한 번에 보여 주는 포켓몬 수 (POL-CMP-10) */
export const MAX_COMPANIONS = 6

/** 트리 옆과 랜딩의 포켓몬 한 마리가 이로치로 보일 확률 */
export const COMPANION_SHINY_RATE = 0.2

/** 트리 옆을 걷는 포켓몬 한 마리. 대체 팩이면 기본 오너먼트다 */
export interface CompanionWalker {
  key: number
  homeIndex?: number
  imageUrl: string
  /** 이로치 이미지를 불러오지 못하면 보여 줄 일반 이미지 (POL-IP-03) */
  fallbackImageUrl?: string
  shiny?: boolean
  name: string
}

/** 0 이상 1 미만 난수. 예측하기 어렵게 `crypto.getRandomValues`로 뽑는다 (POL-CMP-11) */
function secureRandom(): number {
  const value = new Uint32Array(1)
  crypto.getRandomValues(value)
  return value[0] / 2 ** 32
}

interface Roll {
  /** 6마리를 넘을 때 작은 순서로 고른다 */
  rank: number
  shiny: boolean
}

/**
 * 뽑은 결과. 저장하지 않고 이 페이지를 연 동안만 기억한다 (POL-CMP-11).
 * 같은 화면에서 트리를 다시 불러와도(장식 쪽 넘기기, 공개 시각 재조회) 포켓몬이 바뀌지 않고, 새로고침하면 다시 뽑는다
 */
const rolls = new Map<string, Roll>()

/** 내 트리에서 당겼을 때 그 트리의 추첨 결과만 비운다. */
export function rerollCompanions(treeId: string, companions: readonly Companion[]) {
  for (const { dexNo } of companions) rolls.delete(`${treeId}:${dexNo}`)
  const walkers = pickCompanions(treeId, companions, 'pokemon')
  // 표시 순서는 유지하고, 이번에 뽑은 무작위 순위로 출발 위치만 섞는다.
  const positions = walkers
    .map(({ key }) => key)
    .sort((a, b) => rollFor(treeId, a).rank - rollFor(treeId, b).rank)
  return walkers.map((walker) => ({ ...walker, homeIndex: positions.indexOf(walker.key) }))
}

function rollFor(treeId: string, dexNo: number): Roll {
  const key = `${treeId}:${dexNo}`
  let roll = rolls.get(key)
  if (!roll) {
    roll = { rank: secureRandom(), shiny: secureRandom() < COMPANION_SHINY_RATE }
    rolls.set(key, roll)
  }
  return roll
}

/** 랜딩의 두 자리는 같은 종이어도 독립적으로 뽑고 새로고침까지 유지한다. */
export function landingShiny(slot: 'delibird' | 'popular', dexNo: number) {
  return rollFor(`landing:${slot}`, dexNo).shiny
}

/**
 * 트리 옆을 걸을 포켓몬을 고른다 (POL-CMP-10·11).
 * 6마리를 넘으면 무작위 6마리, 한 마리당 20% 확률로 이로치다. 순서는 서버 순서(답장을 연 순서)를 지킨다.
 * 대체 팩이면 포켓몬 대신 기본 오너먼트를 보여 준다 (POL-CMP-07). 설정을 아직 못 받았으면 아무도 보여 주지 않는다
 */
export function pickCompanions(
  treeId: string,
  companions: readonly Companion[] | undefined,
  pack: AppConfigResponse['characterPack'] | undefined,
): CompanionWalker[] {
  if (!companions || companions.length === 0 || !pack) return []
  const chosen =
    companions.length <= MAX_COMPANIONS
      ? companions
      : (() => {
          const picked = new Set(
            [...companions]
              .sort((a, b) => rollFor(treeId, a.dexNo).rank - rollFor(treeId, b.dexNo).rank)
              .slice(0, MAX_COMPANIONS)
              .map((companion) => companion.dexNo),
          )
          return companions.filter((companion) => picked.has(companion.dexNo))
        })()

  return chosen.map(({ dexNo, pokemon }) => {
    if (pack === 'ornament') {
      return { key: dexNo, imageUrl: assets.defaultOrnament, name: strings.tree.companionOrnament }
    }
    return rollFor(treeId, dexNo).shiny
      ? {
          key: dexNo,
          imageUrl: pokemon.shinyImageUrl,
          fallbackImageUrl: pokemon.imageUrl,
          shiny: true,
          name: pokemon.name,
        }
      : { key: dexNo, imageUrl: pokemon.imageUrl, name: pokemon.name }
  })
}
