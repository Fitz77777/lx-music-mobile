import { getAccentColor } from './accents'
import { createThemeColors } from './palette'

/** 浅色 / 深色的文字基色（与旧版绿色、黑色主题一致） */
const FONT_LIGHT = 'rgb(33, 33, 33)'
const FONT_DARK = 'rgb(255, 255, 255)'

/**
 * 由「明暗 + 强调色」生成共享组件使用的 `LX.ActiveTheme`。
 *
 * 共享组件（输入框、列表行、弹窗、Android 界面）仍然按 `c-font` / `c-primary`
 * 这套键取色，这里用同一套键现算，避免逐处改写 86 个调用点。
 */
export const buildActiveTheme = (isDark: boolean, accentId?: string): LX.ActiveTheme => {
  const primary = getAccentColor(accentId)
  const colors = createThemeColors(primary, isDark ? FONT_DARK : FONT_LIGHT, isDark)

  const ext = isDark
    ? {
        'c-app-background': 'rgba(0, 0, 0, 0)',
        'c-main-background': 'rgba(19, 19, 19, 0.95)',
        'c-badge-primary': colors['c-primary-dark-200'],
        'c-badge-secondary': primary,
        'c-badge-tertiary': colors['c-primary-dark-300'],
      }
    : {
        'c-app-background': colors['c-primary-light-600-alpha-700'],
        'c-main-background': 'rgba(255, 255, 255, 0.90)',
        'c-badge-primary': primary,
        'c-badge-secondary': '#4baed5',
        'c-badge-tertiary': '#e7aa36',
      }

  return {
    id: isDark ? 'dark' : 'light',
    name: isDark ? '深色' : '浅色',
    isDark,
    ...colors,
    ...ext,
    'bg-image-position': 'center',
    'bg-image-size': 'cover',
    'c-font': colors['c-850'],
    'c-font-label': colors['c-450'],
    'c-primary-font': primary,
    'c-primary-font-hover': colors['c-primary-alpha-300'],
    'c-primary-font-active': colors['c-primary-dark-100-alpha-200'],
    'c-primary-background': colors['c-primary-light-400-alpha-700'],
    'c-primary-background-hover': colors['c-primary-light-300-alpha-800'],
    'c-primary-background-active': colors['c-primary-light-100-alpha-800'],
    'c-primary-input-background': colors['c-primary-light-400-alpha-700'],
    'c-button-font': colors['c-primary-alpha-100'],
    'c-button-font-selected': colors['c-primary-dark-100-alpha-100'],
    'c-button-background': colors['c-primary-light-400-alpha-700'],
    'c-button-background-selected': colors['c-primary-alpha-600'],
    'c-button-background-hover': colors['c-primary-light-300-alpha-600'],
    'c-button-background-active': colors['c-primary-light-100-alpha-600'],
    'c-list-header-border-bottom': colors['c-primary-alpha-900'],
    'c-content-background': colors['c-primary-light-1000'],
    'c-border-background': colors['c-primary-light-100-alpha-700'],
  } as unknown as LX.ActiveTheme
}
