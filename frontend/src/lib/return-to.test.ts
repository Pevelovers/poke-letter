import { setReturnTo, takeReturnTo } from './return-to'

describe('return-to', () => {
  afterEach(() => sessionStorage.clear())

  it('적어 둔 경로를 한 번만 꺼낸다', () => {
    setReturnTo('/pokemon/25/write')
    expect(takeReturnTo()).toBe('/pokemon/25/write')
    expect(takeReturnTo()).toBeNull()
  })

  it('서비스 밖 주소는 받지 않는다', () => {
    setReturnTo('//evil.example')
    expect(takeReturnTo()).toBeNull()
    setReturnTo('https://evil.example')
    expect(takeReturnTo()).toBeNull()
  })
})
