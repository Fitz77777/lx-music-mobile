/**
 * iOS 设计令牌（经典 HIG）
 *
 * 这里的尺寸全部使用 iOS point，不经过 Android 的 scaleSize/setSpText 缩放。
 * 颜色遵循 Apple 系统语义色，亮/暗两套，供 iOS 视图层使用。
 */
import { StyleSheet, type TextStyle } from 'react-native'

export interface IOSColors {
  // 背景
  background: string
  secondaryBackground: string
  tertiaryBackground: string
  /**
   * 页面画布底色：没有主题背景图时等于 groupedBackground；
   * 有背景图时为 transparent，让最底层的背景图透出来。
   */
  canvas: string
  /**
   * 分组背景：渐变模式下页面画布的底色（半透明，让舞台渐变透出来）。
   */
  groupedBackground: string
  /**
   * 纯色模式页面底色（参考系统分组背景的柔和中性色）：
   * 浅色 #FAFAFA（卡片仍为白色），深色 #161618（卡片 #242426）。
   */
  solidBackground: string
  /** 纯色模式卡片/浮层底色（浅色 #FFFFFF / 深色 #242426） */
  solidCard: string
  /** 卡片底色（原型 --card） */
  secondaryGroupedBackground: string
  tertiaryGroupedBackground: string
  /** 卡片内行按下时的底色 */
  cardPressed: string

  // 文本
  label: string
  secondaryLabel: string
  tertiaryLabel: string
  quaternaryLabel: string
  placeholderText: string

  // 分隔线
  separator: string
  opaqueSeparator: string
  /** 卡片内的行分隔线（原型 --separator） */
  rowSeparator: string

  // 填充
  fill: string
  secondaryFill: string
  tertiaryFill: string
  quaternaryFill: string

  // 固定系统色
  systemBlue: string
  systemGreen: string
  systemRed: string
  systemOrange: string
  systemYellow: string
  systemPurple: string
  systemGray: string

  // 开关
  /** 开关关闭态轨道色 */
  switchTrackOff: string

  // 导航栏 / 标签栏
  /**
   * 导航栏 / 标签栏 / 底部浮层背板底色。
   * 项目没有原生模糊库，用不透明底色替代毛玻璃，避免内容从栏后透出。
   */
  barBackgroundOpaque: string

  // 遮罩 / 阴影
  overlay: string
  shadow: string

  // Toast
  toastBackground: string
  toastLabel: string

  /** 强调色 / 深色蒙版上的文字与图标 */
  onAccent: string
  /** 封面、图片上的小角标蒙版 */
  imageOverlay: string
  /** 页面级深色蒙版（歌手页头部等） */
  scrim: string

  // ===== iOS 26 Liquid Glass =====
  /** 液态玻璃表面：普通 / 加强 / 极薄 */
  glass: string
  glassStrong: string
  glassThin: string
  /** 玻璃边缘高光与描边 */
  glassBorder: string
  glassHighlight: string
  /** 菜单 / 弹出层 */
  menuBackground: string
  sheetBackground: string
  /** 底部标签栏容器与选中胶囊 */
  tabBarBackground: string
  tabSelected: string
  /** 底部悬浮 chrome 的半透明玻璃底（配合系统模糊使用，让下层内容透出来） */
  chromeGlass: string
  chromeSelected: string
  /** 悬浮迷你播放器 */
  miniBackground: string
  /** 强调色的柔和底 */
  accentSoft: string
  accentGlow: string
  /** 封面边缘描边 */
  coverRing: string
  /** 通用按下蒙层 */
  press: string
  /** 列表 / 卡片在玻璃上的淡底 */
  cardBackground: string
}

export const iosColorsLight: IOSColors = {
  background: '#FFFFFF',
  secondaryBackground: '#F2F2F7',
  tertiaryBackground: '#FFFFFF',
  canvas: '#F2F2F7',
  groupedBackground: '#F2F2F7',
  solidBackground: '#F2F2F7',
  solidCard: '#FFFFFF',
  secondaryGroupedBackground: '#FFFFFF',
  tertiaryGroupedBackground: '#F2F2F7',
  cardPressed: 'rgba(60, 60, 67, 0.06)',

  label: '#0B0B0D',
  secondaryLabel: 'rgba(60, 60, 67, 0.62)',
  tertiaryLabel: 'rgba(60, 60, 67, 0.34)',
  quaternaryLabel: 'rgba(60, 60, 67, 0.18)',
  placeholderText: 'rgba(60, 60, 67, 0.32)',

  separator: 'rgba(60, 60, 67, 0.16)',
  opaqueSeparator: '#C6C6C8',
  rowSeparator: 'rgba(60, 60, 67, 0.10)',

  fill: 'rgba(118, 118, 128, 0.14)',
  secondaryFill: 'rgba(118, 118, 128, 0.11)',
  tertiaryFill: 'rgba(118, 118, 128, 0.08)',
  quaternaryFill: 'rgba(116, 116, 128, 0.05)',

  systemBlue: '#007AFF',
  systemGreen: '#34C759',
  systemRed: '#FF3B30',
  systemOrange: '#FF9500',
  systemYellow: '#FFCC00',
  systemPurple: '#AF52DE',
  systemGray: '#8E8E93',

  switchTrackOff: 'rgba(118, 118, 128, 0.20)',

  barBackgroundOpaque: '#FFFFFF',

  overlay: 'rgba(20, 20, 30, 0.34)',
  shadow: 'rgba(20, 20, 40, 0.12)',

  toastBackground: '#FFFFFF',
  toastLabel: '#0B0B0D',

  onAccent: '#FFFFFF',
  imageOverlay: 'rgba(0, 0, 0, 0.28)',
  scrim: 'rgba(0, 0, 0, 0.45)',

  glass: '#FFFFFF',
  glassStrong: '#FFFFFF',
  glassThin: '#FFFFFF',
  glassBorder: 'rgba(255, 255, 255, 0.72)',
  glassHighlight: 'rgba(255, 255, 255, 0.92)',
  menuBackground: '#FFFFFF',
  sheetBackground: '#FFFFFF',
  tabBarBackground: '#FFFFFF',
  tabSelected: '#E3E3E8',
  chromeGlass: 'rgba(255, 255, 255, 0.42)',
  chromeSelected: 'rgba(255, 255, 255, 0.66)',
  miniBackground: '#FFFFFF',
  accentSoft: 'rgba(232, 53, 46, 0.12)',
  accentGlow: 'rgba(232, 53, 46, 0.30)',
  coverRing: 'rgba(255, 255, 255, 0.55)',
  press: 'rgba(60, 60, 67, 0.08)',
  cardBackground: '#FFFFFF',
}

export const iosColorsDark: IOSColors = {
  background: '#070709',
  secondaryBackground: '#1C1C20',
  tertiaryBackground: '#2C2C2E',
  canvas: '#161618',
  groupedBackground: '#161618',
  solidBackground: '#161618',
  solidCard: '#242426',
  secondaryGroupedBackground: '#242426',
  tertiaryGroupedBackground: '#2C2C2E',
  cardPressed: 'rgba(255, 255, 255, 0.07)',

  label: '#F5F5F7',
  secondaryLabel: 'rgba(235, 235, 245, 0.62)',
  tertiaryLabel: 'rgba(235, 235, 245, 0.34)',
  quaternaryLabel: 'rgba(235, 235, 245, 0.16)',
  placeholderText: 'rgba(235, 235, 245, 0.30)',

  separator: 'rgba(255, 255, 255, 0.10)',
  opaqueSeparator: '#38383A',
  rowSeparator: 'rgba(255, 255, 255, 0.075)',

  fill: 'rgba(118, 118, 128, 0.24)',
  secondaryFill: 'rgba(118, 118, 128, 0.20)',
  tertiaryFill: 'rgba(118, 118, 128, 0.15)',
  quaternaryFill: 'rgba(118, 118, 128, 0.10)',

  systemBlue: '#0A84FF',
  systemGreen: '#30D158',
  systemRed: '#FF453A',
  systemOrange: '#FF9F0A',
  systemYellow: '#FFD60A',
  systemPurple: '#BF5AF2',
  systemGray: '#8E8E93',

  switchTrackOff: 'rgba(120, 120, 128, 0.32)',

  barBackgroundOpaque: '#242426',

  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.5)',

  toastBackground: '#2C2C2E',
  toastLabel: '#F5F5F7',

  onAccent: '#FFFFFF',
  imageOverlay: 'rgba(0, 0, 0, 0.28)',
  scrim: 'rgba(0, 0, 0, 0.45)',

  glass: '#242426',
  glassStrong: '#242426',
  glassThin: '#242426',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassHighlight: 'rgba(255, 255, 255, 0.22)',
  menuBackground: '#2C2C2E',
  sheetBackground: '#2C2C2E',
  tabBarBackground: '#242426',
  tabSelected: '#3A3A3C',
  chromeGlass: 'rgba(36, 36, 38, 0.46)',
  chromeSelected: 'rgba(70, 70, 74, 0.62)',
  miniBackground: '#242426',
  accentSoft: 'rgba(232, 53, 46, 0.20)',
  accentGlow: 'rgba(232, 53, 46, 0.30)',
  coverRing: 'rgba(255, 255, 255, 0.10)',
  press: 'rgba(255, 255, 255, 0.08)',
  cardBackground: '#242426',
}

export type IOSTextStyleName =
  | 'largeTitle'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subheadline'
  | 'footnote'
  | 'caption1'
  | 'caption2'

export interface IOSTextStyle {
  fontSize: number
  lineHeight: number
  fontWeight: TextStyle['fontWeight']
  letterSpacing?: number
}

/** Apple 默认文本样式（SF Pro，pt） */
export const iosTypography: Record<IOSTextStyleName, IOSTextStyle> = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.37 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 0.36 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.26 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.45 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.41 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: -0.41 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: -0.32 },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.24 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: -0.08 },
  caption1: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '400', letterSpacing: 0.07 },
}

export const iosSpacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const

/**
 * 统一圆角阶梯（HIG）：全 app 只有这三档 + 两个特例。
 * - control：按钮 / 输入框 / 菜单等小控件
 * - card：卡片 / 分组列表 / 弹窗
 * - sheet：Sheet / 大浮层（顶部圆角）
 */
export const iosRadius = {
  /** 小控件（分段按钮等） */
  control: 12,
  /** 卡片 */
  card: 22,
  /** 大卡片 / 每日推荐 */
  cardLarge: 28,
  /** 分组列表 / 面板 */
  sheet: 26,
  /** 底部大浮层 / 搜索页（统一 14） */
  sheetLarge: 14,
  /** 封面类图片 */
  cover: 20,
  /** 胶囊 / 圆形（全高圆角） */
  pill: 999,
} as const

/**
 * iOS 26 液态玻璃：用极轻投影 + 边缘高光表达悬浮层次。
 * 玻璃表面本身由 GlassSurface 组件绘制渐变描边与顶部高光。
 */
export const iosShadow = {
  chip: { shadowColor: '#141428', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  float: { shadowColor: '#141428', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  raised: { shadowColor: '#141428', shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
} as const

/** 1 物理像素（2x/3x 屏为 0.5pt） */
export const iosHairline = StyleSheet.hairlineWidth

export const iosRowHeight = {
  /** 只有标题 */
  standard: 44,
  /** 标题 + 副标题 */
  subtitle: 52,
  /** 标题 + 副标题 + 封面 */
  artwork: 60,
  /** 歌曲行（原型 68pt / 封面 56pt） */
  song: 68,
  /** 设置行（原型 48pt） */
  setting: 48,
} as const

export const iosBarHeight = {
  navBar: 44,
  largeTitle: 52,
  tabBar: 54,
  /** iOS 26 悬浮标签栏（原型 62pt） */
  floatingTabBar: 62,
  searchBar: 36,
  segmented: 32,
  playerBar: 56,
  /** 浮动迷你播放器卡片 */
  miniPlayer: 54,
} as const

/**
 * 首页内容底部留白：浮动迷你播放器 + 标签栏 + 底部安全区。
 * 列表内容可以滚到这两层浮层下面，最后一行仍能完整露出。
 */
export const iosHomeBottomInset = 168

/**
 * 平板（iPad / Android 平板）布局令牌，参考 music-player-ipad 原型。
 * 平板组件不区分平台（无 .ios 后缀），设计同步到两端。
 */
export const iosPad = {
  /** 横屏侧边栏宽度（原型 .sidebar 258） */
  sidebarWidth: 258,
  /** 竖屏图标栏宽度（原型 .rail 88，Android 96） */
  railWidth: 88,
  railWidthAndroid: 96,
  /** 外壳留白与卡片间距（原型 .app padding 14/16、gap 16） */
  appPadding: 16,
  appGap: 16,
  /** 兼容车机分支的旧 Pad 外壳 */
  playerLandscapeSideWidth: 440,
  contentPadding: 26,
  miniPlayerBottom: 22,
  /** 内容区底部播放条（原型 .player-bar：高 80、圆角 22、距边 14） */
  playerBarHeight: 80,
  playerBarRadius: 22,
  playerBarInset: 14,
  /** 居中浮层卡片宽度 */
  sheetWidth: 460,
  /** 居中浮层卡片圆角（比手机 Sheet 的 20 略大） */
  sheetRadius: 24,
  /** 封面最大尺寸 */
  artMaxSize: 520,
} as const

/** 平板内容底部留白：播放条 80 + 底距 14 + 余量 */
export const iosPadBottomInset = 108

/** 推入页列表需要避开的迷你播放条区域：播放条高度 + 底距，不再多留 */
export const iosPadPlayerOverlayInset = iosPad.playerBarHeight + iosPad.playerBarInset


export const iosMotion = {
  pressOpacity: 0.55,
  fast: 180,
  normal: 260,
  spring: {
    damping: 22,
    stiffness: 250,
    mass: 0.9,
  },
} as const

/** 给颜色追加透明度，支持 #rgb / #rrggbb / rgb() / rgba() */
export const withAlpha = (color: string, alpha: number): string => {
  const rgba = parseColor(color)
  if (!rgba) return color
  return `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${alpha})`
}

/** 解析颜色为 [r, g, b] */
export const parseColor = (color: string): [number, number, number] | null => {
  const value = color.trim()
  if (value.startsWith('#')) {
    const hex = value.slice(1)
    if (hex.length == 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ]
    }
    if (hex.length == 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ]
    }
    return null
  }

  const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(value)
  if (!match) return null
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

/** 相对亮度，用于判断强调色在亮/暗背景下是否可用 */
export const relativeLuminance = (color: string): number | null => {
  const rgb = parseColor(color)
  if (!rgb) return null
  const [r, g, b] = rgb.map(v => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** 取强调色上的文字色：接近白色/浅黄色时改用深色文字，避免白底白字 */
export const getOnAccentColor = (accent: string): string => {
  const luminance = relativeLuminance(accent)
  if (luminance == null) return '#FFFFFF'
  return luminance > 0.6 ? '#1C1C1E' : '#FFFFFF'
}

export const getIOSColors = (isDark: boolean, accent?: string): IOSColors => {
  const colors = isDark ? iosColorsDark : iosColorsLight
  if (!accent) return colors
  const onAccent = getOnAccentColor(accent)
  return onAccent == colors.onAccent ? colors : { ...colors, onAccent }
}

/**
 * 把 LX 主题主色转成 iOS 强调色。
 * 主色过亮（浅色模式）或过暗（深色模式）时对比度不足，回退系统蓝。
 */

