import { memo, useEffect, useRef, useState } from 'react'
import { Animated, Pressable, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from './Text'

export interface SegmentedControlProps {
  values: readonly string[]
  selectedIndex: number
  onChange: (index: number) => void
  style?: StyleProp<ViewStyle>
  /** 更紧凑的尺寸，用于工具栏 */
  small?: boolean
  /** 自定义高度；传入时优先于 small，用于与同一行的其它控件对齐 */
  height?: number
  /** 每个分段的固定宽度（不传则等分整个容器宽度，容器自适应内容） */
  segmentWidth?: number
}

const HEIGHT = 32
const SMALL_HEIGHT = 28
const PADDING = 2

/** iOS 分段控件（UISegmentedControl 风格） */
export default memo(({
  values,
  selectedIndex,
  onChange,
  style,
  small = false,
  height: heightOverride,
  segmentWidth,
}: SegmentedControlProps) => {
  const { colors, isDark, typography } = useIOSTheme()
  const height = heightOverride ?? (small ? SMALL_HEIGHT : HEIGHT)
  const thumbHeight = height - PADDING * 2
  const cornerRadius = Math.round(height * 0.28)
  const [width, setWidth] = useState(0)
  const animation = useRef(new Animated.Value(selectedIndex)).current

  // 固定分段宽度时容器按内容撑开，不再等分父级宽度
  const thumbWidth = segmentWidth ?? (width > 0 ? (width - PADDING * 2) / Math.max(values.length, 1) : 0)
  const containerWidth = segmentWidth ? segmentWidth * values.length + PADDING * 2 : undefined

  // 分段本身变了（换音源/重新挂载后恢复选中项）时直接归位，
  // 避免动画值还停在旧位置、滑块和高亮文案对不上
  const valuesKey = values.join('|')
  const prevValuesKey = useRef(valuesKey)
  useEffect(() => {
    if (prevValuesKey.current != valuesKey) {
      prevValuesKey.current = valuesKey
      animation.setValue(selectedIndex)
      return
    }
    Animated.timing(animation, {
      toValue: selectedIndex,
      duration: 180,
      useNativeDriver: true,
    }).start()
  }, [animation, selectedIndex, valuesKey])

  const handleLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width)
  }

  const translateX = animation.interpolate({
    inputRange: values.length > 1 ? values.map((_, index) => index) : [0, 1],
    outputRange: values.length > 1 ? values.map((_, index) => index * thumbWidth) : [0, 0],
    extrapolate: 'clamp',
  })

  return (
    <View
      onLayout={handleLayout}
      style={[{
        height,
        width: containerWidth,
        borderRadius: cornerRadius,
        padding: PADDING,
        backgroundColor: colors.fill,
        flexDirection: 'row',
      }, style]}
    >
      {thumbWidth > 0
        ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: PADDING,
                left: PADDING,
                width: thumbWidth,
                height: thumbHeight,
                borderRadius: cornerRadius - 1,
                backgroundColor: isDark ? '#636366' : '#FFFFFF',
                transform: [{ translateX }],
                shadowColor: '#000',
                shadowOpacity: isDark ? 0 : 0.12,
                shadowRadius: 3,
                shadowOffset: { width: 0, height: 1 },
                elevation: isDark ? 0 : 1,
              }}
            />
          )
        : null}
      {
        values.map((value, index) => {
          const selected = index == selectedIndex
          return (
            <Pressable
              key={`${index}-${value}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => { onChange(index) }}
              style={{
                width: segmentWidth,
                flex: segmentWidth ? undefined : 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IOSText
                variant={small ? 'footnote' : 'subheadline'}
                size={small ? typography.footnote.fontSize : 13}
                weight={selected ? '600' : '400'}
                color={selected ? colors.label : colors.secondaryLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
              >{value}</IOSText>
            </Pressable>
          )
        })
      }
    </View>
  )
})
