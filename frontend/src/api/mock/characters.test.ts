import { mockCharacters } from '@/api/mock/characters'

describe('목 포켓몬 그림 (#265)', () => {
  const byDex = (dexNo: number) =>
    mockCharacters.find((c) => c.dexNo === dexNo && c.form === 'base')!

  it('피카츄는 암컷 그림이고, 이로치도 이로치 암컷 그림이다 (운영 시드와 같다)', () => {
    const pikachu = byDex(25)

    expect(pikachu.imageUrl).toMatch(/\/sprites\/pokemon\/female\/25\.png$/)
    expect(pikachu.shinyImageUrl).toMatch(/\/sprites\/pokemon\/shiny\/female\/25\.png$/)
  })

  it('다른 포켓몬은 기본 그림과 이로치 그림 그대로다', () => {
    const bulbasaur = byDex(1)

    expect(bulbasaur.imageUrl).toMatch(/\/sprites\/pokemon\/1\.png$/)
    expect(bulbasaur.shinyImageUrl).toMatch(/\/sprites\/pokemon\/shiny\/1\.png$/)
    expect(byDex(26).imageUrl).not.toContain('/female/')
  })
})
