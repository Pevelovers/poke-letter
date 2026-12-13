import {
  clearLastLoginProvider,
  getLastLoginProvider,
  setLastLoginProvider,
} from '@/lib/last-login-provider'

describe('last-login-provider', () => {
  beforeEach(() => localStorage.clear())

  it('기록이 없으면 null', () => {
    expect(getLastLoginProvider()).toBeNull()
  })

  it('저장한 제공자를 돌려주고 지우면 null', () => {
    setLastLoginProvider('naver')
    expect(getLastLoginProvider()).toBe('naver')
    clearLastLoginProvider()
    expect(getLastLoginProvider()).toBeNull()
  })

  it('알 수 없는 값은 무시한다', () => {
    localStorage.setItem('pokeletter:lastLoginProvider', 'apple')
    expect(getLastLoginProvider()).toBeNull()
  })
})
