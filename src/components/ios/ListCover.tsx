import { memo } from 'react'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import CoverArt from './CoverArt'

/** 自建歌单无封面时的音符占位，与 iPhone「我的」页一致 */
const NoteIcon = ({ size, color }: { size: number, color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18V5l12-2v13" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M9 18a3 3 0 1 1-3-3M21 16a3 3 0 1 1-3-3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
)

/**
 * 歌单封面：沿用 iPhone 版 `MineListRow` 的规则——
 * 有图用图，无图用 seed 渐变 + 居中音符。
 */
export default memo(({ url, seed, size = 32, radius = 9 }: {
  url?: string
  seed?: string | number
  size?: number
  radius?: number
}) => (
  <CoverArt url={url} seed={seed} size={size} radius={radius}>
    {url
      ? null
      : (
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <NoteIcon size={Math.round(size * 0.46)} color="rgba(70,70,80,0.55)" />
          </View>
        )}
  </CoverArt>
))
