import { memo, useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export interface IOSSwitchProps {
  value: boolean
  onValueChange?: (value: boolean) => void
  disabled?: boolean
}

/** 原型尺寸：51 × 31 的轨道 + 27 的白色滑块，开启时轨道填充强调色 */
const TRACK_WIDTH = 51
const TRACK_HEIGHT = 31
const THUMB_SIZE = 27
const TRACK_PADDING = 2
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE - TRACK_PADDING * 2

/**
 * iOS 26 开关：完全自绘，避免 Android 原生 Material Switch
 * 出现大滑块、细轨道、水波纹等与原型不一致的样式。
 */
export default memo(({ value, onValueChange, disabled }: IOSSwitchProps) => {
  const { colors, accent } = useIOSTheme()
  const progress = useRef(new Animated.Value(value ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [progress, value])

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: disabled ?? false }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => { onValueChange?.(!value) }}
      style={{ opacity: disabled ? 0.45 : 1 }}
    >
      <View style={{
        width: TRACK_WIDTH,
        height: TRACK_HEIGHT,
        borderRadius: TRACK_HEIGHT / 2,
        backgroundColor: value ? accent : colors.switchTrackOff,
        justifyContent: 'center',
      }}
      >
        <Animated.View style={{
          width: THUMB_SIZE,
          height: THUMB_SIZE,
          borderRadius: THUMB_SIZE / 2,
          marginLeft: TRACK_PADDING,
          backgroundColor: '#FFFFFF',
          shadowColor: '#000000',
          shadowOpacity: 0.16,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
          transform: [{
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, THUMB_TRAVEL],
            }),
          }],
        }}
        />
      </View>
    </Pressable>
  )
})
