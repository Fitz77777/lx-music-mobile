import { createContext } from 'react'

import { DEFAULT_ACCENT_ID } from '@/theme/accents'
import { buildActiveTheme } from '@/theme/activeTheme'

interface InitState {
  /** 当前是否为深色（由「外观模式 + 系统外观」解析而来） */
  shouldUseDarkColors: boolean
  theme: LX.ActiveTheme
}

/**
 * 主题状态：只有「明暗 + 强调色」两个维度。
 * 共享组件通过 ThemeContext 拿到现算好的 `LX.ActiveTheme`。
 */
const state: InitState = {
  shouldUseDarkColors: false,
  theme: buildActiveTheme(false, DEFAULT_ACCENT_ID),
}

export const ThemeContext = createContext(state.theme)

export default state
