import { memo, useEffect, useRef, type Ref } from 'react'
import { Animated, Pressable, View, type View as ViewType, type StyleProp, type ViewStyle } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import GlassSurface from './Glass'
import IOSIcon from './Icon'
import IOSText from './Text'
import { getSourceColor } from './sourceColor'

export interface IOSSourcePillProps {
  /** 音源 id */
  source: string
  /** 当前音源名称 */
  label: string
  anchorRef?: Ref<ViewType>
  onPress: () => void
  onLongPress?: () => void
  disabled?: boolean
  /** 菜单是否展开：展开时箭头旋转 180° */
  open?: boolean
  style?: StyleProp<ViewStyle>
}

/**
 * iOS 26 音源气泡（原型 .pill）：白色液态玻璃胶囊，
 * 左侧是音源品牌色圆点，右侧是向下箭头。
 */
export default memo(({ source, label, anchorRef, onPress, onLongPress, disabled, open = false, style }: IOSSourcePillProps) => {
  const { colors, solidBackground } = useIOSTheme()
  const turn = useRef(new Animated.Value(open ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(turn, {
      toValue: open ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start()
  }, [open, turn])

  return (
    <GlassSurface
      radius={999}
      intensity="regular"
      shadow="chip"
      solid={solidBackground}
      style={[{ height: 34 }, style]}
    >
      <Pressable
        ref={anchorRef}
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 12,
          height: '100%',
          opacity: pressed ? 0.7 : disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        })}
      >
        <View style={{
          width: 7,
          height: 7,
          borderRadius: 4,
          backgroundColor: getSourceColor(source),
        }} />
        <IOSText size={13} weight="600" numberOfLines={1} style={{ maxWidth: 130 }}>{label}</IOSText>
        <Animated.View style={{
          transform: [{
            rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['90deg', '270deg'] }),
          }],
        }}>
          <IOSIcon name="chevron-right" size={11} color={colors.secondaryLabel} />
        </Animated.View>
      </Pressable>
    </GlassSurface>
  )
})
