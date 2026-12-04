/**
 * 强调色调色板（iOS 系统色 8 色）。
 *
 * 主题体系精简后只保留「明暗 + 强调色」：强调色决定主色（c-primary*）与按钮色，
 * 明暗决定中性灰阶，其余颜色全部由这两者现算。
 */
export type IOSAccentNameKey =
  | 'theme_accent_red'
  | 'theme_accent_orange'
  | 'theme_accent_yellow'
  | 'theme_accent_green'
  | 'theme_accent_mint'
  | 'theme_accent_blue'
  | 'theme_accent_purple'
  | 'theme_accent_pink'

export interface IOSAccent {
  id: string
  /** i18n key */
  nameKey: IOSAccentNameKey
  color: string
}

export const IOS_ACCENTS: readonly IOSAccent[] = [
  { id: 'red', nameKey: 'theme_accent_red', color: 'rgb(255, 59, 48)' },
  { id: 'orange', nameKey: 'theme_accent_orange', color: 'rgb(255, 149, 0)' },
  { id: 'yellow', nameKey: 'theme_accent_yellow', color: 'rgb(255, 204, 0)' },
  { id: 'green', nameKey: 'theme_accent_green', color: 'rgb(52, 199, 89)' },
  { id: 'mint', nameKey: 'theme_accent_mint', color: 'rgb(0, 199, 190)' },
  { id: 'blue', nameKey: 'theme_accent_blue', color: 'rgb(0, 122, 255)' },
  { id: 'purple', nameKey: 'theme_accent_purple', color: 'rgb(175, 82, 222)' },
  { id: 'pink', nameKey: 'theme_accent_pink', color: 'rgb(255, 45, 85)' },
] as const

export const DEFAULT_ACCENT_ID = 'red'

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** 自定义强调色以 #rgb / #rrggbb 存进 theme.accent */
export const isCustomAccent = (id?: string): id is string => !!id && HEX_COLOR_RE.test(id)

export const getAccent = (id?: string): IOSAccent => {
  return IOS_ACCENTS.find(accent => accent.id == id) ?? IOS_ACCENTS[0]
}

export const getAccentColor = (id?: string): string => {
  if (!isCustomAccent(id)) return getAccent(id).color
  const raw = id.slice(1)
  const full = raw.length == 3 ? raw.split('').map(c => c + c).join('') : raw
  return `rgb(${parseInt(full.slice(0, 2), 16)}, ${parseInt(full.slice(2, 4), 16)}, ${parseInt(full.slice(4, 6), 16)})`
}
