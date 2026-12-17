import { describe, expect, it } from 'vitest'

import { scrollFog } from './scroll-fog'

/** jsdom은 크기를 계산하지 않으므로 스크롤 값을 직접 넣는다 */
function box(scrollHeight: number, clientHeight: number) {
  const element = document.createElement('div')
  Object.defineProperties(element, {
    scrollHeight: { value: scrollHeight },
    clientHeight: { value: clientHeight },
  })
  return element
}

const fog = (element: HTMLElement) => [
  element.style.getPropertyValue('--fog-top'),
  element.style.getPropertyValue('--fog-bottom'),
]

const FOG = 'var(--fog-size, 24px)'

describe('scrollFog', () => {
  it('내용이 다 보이면 흐리지 않는다', () => {
    const element = box(100, 100)

    scrollFog(element)

    expect(fog(element)).toEqual(['0px', '0px'])
  })

  it('스크롤 위치에 따라 더 볼 내용이 있는 쪽만 흐리게 한다', () => {
    const element = box(300, 100)
    scrollFog(element)
    expect(fog(element)).toEqual(['0px', FOG])

    element.scrollTop = 100
    element.dispatchEvent(new Event('scroll'))
    expect(fog(element)).toEqual([FOG, FOG])

    element.scrollTop = 200
    element.dispatchEvent(new Event('scroll'))
    expect(fog(element)).toEqual([FOG, '0px'])
  })
})
