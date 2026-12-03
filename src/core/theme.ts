import { Appearance } from 'react-native'

import { buildActiveTheme } from '@/theme/activeTheme'
import themeActions from '@/store/theme/action'
import settingState from '@/store/setting/state'
import { updateSetting } from './common'

export type ThemeMode = LX.AppSetting['theme.mode']

/** 外观模式 + 系统外观 → 是否深色 */
export const isDarkMode = (mode: ThemeMode) => {
  if (mode == 'dark') return true
  if (mode == 'light') return false
  return Appearance.getColorScheme() == 'dark'
}

/** 按当前设置重算并应用主题（明暗 + 强调色） */
export const applyTheme = () => {
  const setting = settingState.setting
  themeActions.setTheme(buildActiveTheme(isDarkMode(setting['theme.mode']), setting['theme.accent']))
}

export const setThemeMode = (mode: ThemeMode) => {
  updateSetting({ 'theme.mode': mode })
  applyTheme()
}

export const setThemeAccent = (accent: string) => {
  updateSetting({ 'theme.accent': accent })
  applyTheme()
}
