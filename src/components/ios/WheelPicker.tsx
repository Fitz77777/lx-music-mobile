import { memo, useCallback, useEffect, useRef } from 'react'
import {
  Animated,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from './Text'

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView)

export interface IOSWheelPickerProps {
  /** 展示的文本（已格式化，如 00、01） */
  values: readonly string[]
  /** 当前选中项下标 */
  index: number
  onChange: (index: number) => void
  width?: number
  itemHeight?: number
  /** 可见行数，必须是奇数；默认 5 行 */
  visibleCount?: number
}

const PERSPECTIVE = 800

/**
 * iOS 26 滚轮选择器：吸附滚动 + 中间高亮条 + 上下行淡出/后仰。
 * 不依赖第三方 Picker，避免 Android 原生 Picker 的 Material 样式。
 */
export default memo(({
  values,
  index,
  onChange,
  width = 84,
  itemHeight = 36,
  visibleCount = 5,
}: IOSWheelPickerProps) => {
  const { colors } = useIOSTheme()
  const wheelHeight = itemHeight * visibleCount
  const verticalPadding = itemHeight * Math.floor(visibleCount / 2)
  const scrollY = useRef(new Animated.Value(0)).current
  const scrollRef = useRef<ScrollView>(null)
  const lastIndex = useRef(index)
  const initialized = useRef(false)

  const scrollToIndex = useCallback((target: number, animated: boolean) => {
    scrollRef.current?.scrollTo({ y: target * itemHeight, animated })
  }, [itemHeight])

  const handleLayout = useCallback((_e: LayoutChangeEvent) => {
    if (initialized.current) return
    initialized.current = true
    scrollY.setValue(index * itemHeight)
    scrollToIndex(index, false)
  }, [index, itemHeight, scrollToIndex, scrollY])

  useEffect(() => {
    if (!initialized.current) return
    if (index == lastIndex.current) return
    lastIndex.current = index
    scrollToIndex(index, true)
  }, [index, scrollToIndex])

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!values.length) return
    const rawIndex = Math.round(e.nativeEvent.contentOffset.y / itemHeight)
    const next = Math.min(values.length - 1, Math.max(0, rawIndex))
    if (next == lastIndex.current) return
    lastIndex.current = next
    onChange(next)
  }

  const highlightHeight = itemHeight
  const highlightTop = (wheelHeight - highlightHeight) / 2

  return (
    <View style={{ width, height: wheelHeight }}>
      <View style={{
        position: 'absolute',
        left: 4,
        right: 4,
        top: highlightTop,
        height: highlightHeight,
        borderRadius: 10,
        backgroundColor: colors.fill,
      }} />
      <AnimatedScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: verticalPadding, paddingBottom: verticalPadding }}
        showsVerticalScrollIndicator={false}
        bounces={false}
        snapToInterval={itemHeight}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onLayout={handleLayout}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
      >
        {
          values.map((value, i) => {
            const inputRange = [(i - 1) * itemHeight, i * itemHeight, (i + 1) * itemHeight]
            return (
              <Animated.View
                key={value}
                style={{
                  height: itemHeight,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: scrollY.interpolate({
                    inputRange,
                    outputRange: [0.25, 1, 0.25],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    { perspective: PERSPECTIVE },
                    {
                      rotateX: scrollY.interpolate({
                        inputRange,
                        outputRange: ['55deg', '0deg', '-55deg'],
                        extrapolate: 'clamp',
                      }),
                    },
                    {
                      scale: scrollY.interpolate({
                        inputRange,
                        outputRange: [0.82, 1, 0.82],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                }}
              >
                <IOSText size={20} weight="600">{value}</IOSText>
              </Animated.View>
            )
          })
        }
      </AnimatedScrollView>
    </View>
  )
})
