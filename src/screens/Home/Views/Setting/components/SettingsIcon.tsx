import { memo } from 'react'
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/**
 * 设置首页图标：Lucide 风格的 24pt 线性图标（圆角端点、统一描边）。
 * 路径来自 Lucide (https://lucide.dev)，ISC License，Copyright (c) Lucide Contributors。
 *
 * 直接用 react-native-svg 绘制，避免为十来个图标引入新的图标依赖。
 */
export type SettingsIconName =
  | 'sliders'
  | 'user'
  | 'play'
  | 'search'
  | 'list'
  | 'cloud'
  | 'drive'
  | 'globe'
  | 'ellipsis'
  | 'refresh'
  | 'music'

const ICONS: Record<SettingsIconName, JSX.Element> = {
  sliders: (
    <>
      <Line x1="21" y1="4" x2="14" y2="4" />
      <Line x1="10" y1="4" x2="3" y2="4" />
      <Line x1="21" y1="12" x2="12" y2="12" />
      <Line x1="8" y1="12" x2="3" y2="12" />
      <Line x1="21" y1="20" x2="16" y2="20" />
      <Line x1="12" y1="20" x2="3" y2="20" />
      <Line x1="14" y1="2" x2="14" y2="6" />
      <Line x1="8" y1="10" x2="8" y2="14" />
      <Line x1="16" y1="18" x2="16" y2="22" />
    </>
  ),
  user: (
    <>
      <Circle cx="12" cy="8" r="5" />
      <Path d="M20 21a8 8 0 0 0-16 0" />
    </>
  ),
  play: (
    <>
      <Circle cx="12" cy="12" r="10" />
      <Polygon points="10 8 16 12 10 16 10 8" />
    </>
  ),
  search: (
    <>
      <Circle cx="11" cy="11" r="8" />
      <Path d="m21 21-4.3-4.3" />
    </>
  ),
  list: (
    <>
      <Path d="M21 15V6" />
      <Circle cx="18.5" cy="15.5" r="2.5" />
      <Path d="M12 12H3" />
      <Path d="M16 6H3" />
      <Path d="M12 18H3" />
    </>
  ),
  cloud: (
    <>
      <Path d="M12 13v8" />
      <Path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <Path d="m8 17 4-4 4 4" />
    </>
  ),
  drive: (
    <>
      <Line x1="22" y1="12" x2="2" y2="12" />
      <Path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      <Line x1="6" y1="16" x2="6.01" y2="16" />
      <Line x1="10" y1="16" x2="10.01" y2="16" />
    </>
  ),
  globe: (
    <>
      <Circle cx="12" cy="12" r="10" />
      <Path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <Path d="M2 12h20" />
    </>
  ),
  ellipsis: <Path d="M12 5h.01M12 12h.01M12 19h.01" strokeWidth={2.6} />,
  refresh: (
    <>
      <Path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <Path d="M21 3v5h-5" />
      <Path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <Path d="M8 16H3v5" />
    </>
  ),
  music: (
    <>
      <Circle cx="8" cy="18" r="4" />
      <Path d="M12 18V2l7 4" />
    </>
  ),
}

export interface SettingsIconProps {
  name: SettingsIconName
  size?: number
  color?: string
}

export default memo(({ name, size = 22, color }: SettingsIconProps) => {
  const { accent } = useIOSTheme()

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? accent}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </Svg>
  )
})
