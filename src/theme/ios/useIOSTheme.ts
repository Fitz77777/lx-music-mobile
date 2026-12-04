import { useMemo } from 'react'

import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { getAccentColor } from '@/theme/accents'
import {
  getIOSColors,
  iosBarHeight,
  iosHairline,
  iosMotion,
  iosRadius,
  iosRowHeight,
  iosShadow,
  iosSpacing,
  iosTypography,
  withAlpha,
  type IOSColors,
  type IOSTextStyle,
  type IOSTextStyleName,
} from './tokens'

export interface IOSTheme {
  /** 现算出来的兼容主题（共享组件仍按 c-* 键取色） */
  theme: LX.ActiveTheme
  colors: IOSColors
  /** 强调色：用户选择的 iOS 系统色 */
  accent: string
  typography: Record<IOSTextStyleName, IOSTextStyle>
  spacing: typeof iosSpacing
  radius: typeof iosRadius
  rowHeight: typeof iosRowHeight
  shadow: typeof iosShadow
  barHeight: typeof iosBarHeight
  hairline: number
  motion: typeof iosMotion
  isDark: boolean
  /** 是否使用纯色背景（浅色纯白 / 深色纯黑） */
  solidBackground: boolean
  withAlpha: (color: string, alpha: number) => string
}

export const useIOSTheme = (): IOSTheme => {
  const theme = useTheme()
  // 亮暗与强调色都来自「主题设置」（跟随系统 / 浅色 / 深色 + 8 色强调色）
  const isDark = theme.isDark

  const accentId = useSettingValue('theme.accent')
  const accent = useMemo(() => getAccentColor(accentId), [accentId])
  const background = useSettingValue('theme.background')

  const colors = useMemo(() => getIOSColors(isDark), [isDark])

  return useMemo(() => ({
    theme,
    colors,
    accent,
    typography: iosTypography,
    spacing: iosSpacing,
    radius: iosRadius,
    rowHeight: iosRowHeight,
    shadow: iosShadow,
    barHeight: iosBarHeight,
    hairline: iosHairline,
    motion: iosMotion,
    isDark,
    solidBackground: background == 'solid',
    withAlpha,
  }), [theme, colors, accent, isDark, background])
}
