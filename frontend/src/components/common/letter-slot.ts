import { createContext } from 'react'

/** 게임 화면 안의 편지지와 화면 아래 버튼 영역 */
export const LetterSlot = createContext<{
  paper: HTMLDivElement | null
  actions: HTMLDivElement | null
}>({ paper: null, actions: null })
