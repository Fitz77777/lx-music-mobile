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
  // configUpdated 监听里会调用 applyTheme，这里不要重复构建一次主题
  updateSetting({ 'theme.mode': mode })
}

export const setThemeAccent = (accent: string) => {
  // 拖动取色盘时每帧都会走到这里，只更新设置，主题由 configUpdated 统一应用
  updateSetting({ 'theme.accent': accent })
}
