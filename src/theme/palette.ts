/**
 * 由「强调色 + 明暗」现算整套色板。
 *
 * 原主题体系里每套主题都带一份 4000 行的预生成色板，现在只保留生成算法：
 * 强调色推主色系列（c-primary*），字体色推中性灰阶（c-*）。
 * 算法与旧版 `themes/utils.js` 保持一致，保证换算出同样观感。
 */

interface RGB {
  r: number
  g: number
  b: number
  a?: number
}

/** 解析 `rgb(r, g, b)` / `rgba(r, g, b, a)` */
const parseRGB = (color: string): RGB => {
  const [r = '', g = '', b = '', a] = color.split(',')
  const red = r[3] == 'a' ? r.slice(5) : r.slice(4)
  return {
    r: parseInt(red, 10),
    g: parseInt(g, 10),
    b: parseInt(b, 10),
    a: a == null ? undefined : parseFloat(a),
  }
}

/** 明暗混合：percent 为负变暗、为正变亮（-1 ~ 1） */
export const shade = (percent: number, color: string): string => {
  const { r, g, b, a } = parseRGB(color)
  const darken = percent < 0
  const target = darken ? 0 : 255 * percent
  const scale = darken ? 1 + percent : 1 - percent
  const rr = Math.round(r * scale + target)
  const gg = Math.round(g * scale + target)
  const bb = Math.round(b * scale + target)
  return a == null ? `rgb(${rr}, ${gg}, ${bb})` : `rgba(${rr}, ${gg}, ${bb}, ${a})`
}

/** 调整透明度：percent 为不透明度的衰减比例（0 ~ 1） */
export const alphaShade = (percent: number, color: string): string => {
  const { r, g, b, a } = parseRGB(color)
  const base = a ?? 1
  const alpha = Math.max(0, Math.min(1, base * (1 - percent)))
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`
}

/** 中性灰阶：c-1000 为最深的文字色，数字越小越浅 */
const createFontColors = (color: string, isDark: boolean): Record<string, string> => {
  const colors: Record<string, string> = { 'c-1000': color }
  if (isDark) {
    let pre = color
    for (let i = 1; i < 21; i += 1) {
      pre = shade(-0.05, pre)
      colors[`c-${String(1000 - 50 * i).padStart(3, '0')}`] = pre
    }
  } else {
    for (let i = 1; i < 21; i += 1) {
      colors[`c-${String(1000 - 50 * i).padStart(3, '0')}`] = shade(0.05 * i, color)
    }
  }
  return colors
}

/** 由强调色生成 c-primary* 全套色阶 */
export const createThemeColors = (primary: string, font: string, isDark: boolean): Record<string, string> => {
  const colors: Record<string, string> = { 'c-primary': primary }

  let pre = primary
  for (let i = 1; i < 11; i += 1) {
    pre = shade(isDark ? 0.2 : -0.1, pre)
    colors[`c-primary-dark-${i * 100}`] = pre
    for (let j = 1; j < 10; j += 1) {
      colors[`c-primary-dark-${i * 100}-alpha-${j * 100}`] = alphaShade(0.1 * j, pre)
      colors[`c-primary-alpha-${j * 100}`] = alphaShade(0.1 * j, primary)
    }
  }

  pre = primary
  for (let i = 1; i < 10; i += 1) {
    pre = shade(isDark ? -0.1 : 0.2, pre)
    colors[`c-primary-light-${i * 100}`] = pre
    for (let j = 1; j < 10; j += 1) {
      colors[`c-primary-light-${i * 100}-alpha-${j * 100}`] = alphaShade(0.1 * j, pre)
    }
  }

  pre = shade(isDark ? -0.35 : 1, pre)
  colors['c-primary-light-1000'] = pre
  for (let j = 1; j < 10; j += 1) {
    colors[`c-primary-light-1000-alpha-${j * 100}`] = alphaShade(0.1 * j, pre)
  }

  colors['c-theme'] = isDark ? colors['c-primary-light-900'] : primary

  return { ...colors, ...createFontColors(font, isDark) }
}
