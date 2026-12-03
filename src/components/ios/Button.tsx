import { memo } from 'react'
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSIcon from './Icon'
import IOSText from './Text'

export type IOSButtonVariant = 'filled' | 'tinted' | 'plain' | 'destructive'

export interface IOSButtonProps {
  title: string
  /** 可选前置图标（如播放/收藏），与文字同色 */
  icon?: string
  onPress?: () => void
  variant?: IOSButtonVariant
  /** 语义色：destructive 用于「退出登录 / 删除」，tinted/plain 下显示红字 */
  tone?: 'default' | 'destructive'
  size?: 'regular' | 'small'
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

/**
 * iOS 按钮：填充 / 浅色底 / 纯文字 / 危险操作。
 * 全 App 的 iOS 端动作按钮都走这里，保证高度、圆角、字重一致。
 */
export default memo(({
  title,
  icon,
  onPress,
  variant = 'filled',
  tone = 'default',
  size = 'regular',
  disabled = false,
  style,
}: IOSButtonProps) => {
  const { colors, accent, withAlpha } = useIOSTheme()
  const height = size == 'small' ? 34 : 44
  const isDangerTone = tone == 'destructive' && variant != 'filled' && variant != 'destructive'

  const backgroundColor = (() => {
    if (isDangerTone) return variant == 'tinted' ? withAlpha(colors.systemRed, 0.12) : 'transparent'
    switch (variant) {
      case 'filled': return accent
      case 'tinted': return withAlpha(accent, 0.15)
      case 'destructive': return colors.systemRed
      case 'plain': return 'transparent'
    }
  })()
  const textColor = (() => {
    if (isDangerTone) return colors.systemRed
    switch (variant) {
      case 'filled':
      case 'destructive': return colors.onAccent
      case 'tinted':
      case 'plain': return accent
    }
  })()

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [{
        height,
        borderRadius: 999,
        paddingHorizontal: size == 'small' ? 12 : 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor,
        opacity: disabled ? 0.4 : pressed ? 0.78 : 1,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      }, style]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {icon
          ? <IOSIcon name={icon} size={size == 'small' ? 15 : 17} color={textColor} />
          : null}
        <IOSText
          variant={size == 'small' ? 'subheadline' : 'body'}
          weight="600"
          color={textColor}
          numberOfLines={1}
        >{title}</IOSText>
      </View>
    </Pressable>
  )
})
