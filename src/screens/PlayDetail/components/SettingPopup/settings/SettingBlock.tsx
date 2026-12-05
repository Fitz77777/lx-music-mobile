import { memo, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/** 播放器设置浮层里的分组行：统一内边距 + 行底部分隔线 */
export default memo(({ children, showSeparator = true, style }: {
  children: ReactNode
  showSeparator?: boolean
  style?: StyleProp<ViewStyle>
}) => {
  const { colors, hairline, spacing } = useIOSTheme()
  return (
    <View style={[{ paddingHorizontal: 14, paddingVertical: spacing.md }, style]}>
      {children}
      {showSeparator
        ? (
            <View style={{
              position: 'absolute',
              left: 14,
              right: 0,
              bottom: 0,
              height: hairline,
              backgroundColor: colors.rowSeparator,
            }} />
          )
        : null}
    </View>
  )
})
