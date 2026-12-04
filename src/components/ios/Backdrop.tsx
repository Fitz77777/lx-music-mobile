import { memo } from 'react'
import { StyleSheet, View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/**
 * 页面环境背景：纯色中性灰。
 *
 * 主题不再提供渐变背景；歌单详情头部、播放页等需要氛围的地方
 * 各自用封面取色（CoverGlow / PlayBackground），这里只铺页面底色。
 */
export default memo(() => {
  const { colors } = useIOSTheme()

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.solidBackground }]}
    />
  )
})
