import { memo, useEffect, useRef, useState } from 'react'
import { Animated, Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSIcon from './Icon'
import IOSText from './Text'
import GlassBlur from './GlassBlur'

export interface TabBarItem {
  id: string
  label: string
  icon: string
}

export interface TabBarProps {
  items: readonly TabBarItem[]
  activeId: string
  onChange: (id: string) => void
  style?: StyleProp<ViewStyle>
}

const TAB_ICONS: Record<string, (color: string, size: number) => JSX.Element> = {
  // 推荐：星形
  home: (color, size) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="m12 3.4 2.6 5.35 5.9.86-4.27 4.16 1 5.88L12 16.87l-5.23 2.78 1-5.88L3.5 9.61l5.9-.86L12 3.4Z"
        stroke={color} strokeWidth={1.8} strokeLinejoin="round"
      />
    </Svg>
  ),
  // 歌单：四宫格
  album: (color, size) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3.6" y="3.6" width="7" height="7" rx="2" stroke={color} strokeWidth={1.8} />
      <Rect x="13.4" y="3.6" width="7" height="7" rx="2" stroke={color} strokeWidth={1.8} />
      <Rect x="3.6" y="13.4" width="7" height="7" rx="2" stroke={color} strokeWidth={1.8} />
      <Rect x="13.4" y="13.4" width="7" height="7" rx="2" stroke={color} strokeWidth={1.8} />
    </Svg>
  ),
  // 排行榜：柱状图
  leaderboard: (color, size) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6 20v-8M12 20V4M18 20V9" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    </Svg>
  ),
  // 我的：人像
  love: (color, size) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={1.8} />
      <Path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  ),
}

const TabIcon = ({ name, color, size }: { name: string, color: string, size: number }) => {
  const draw = TAB_ICONS[name]
  return draw ? draw(color, size) : <IOSIcon name={name} size={size} color={color} />
}

/**
 * iOS 26 悬浮标签栏（原型 402×874：左右 21、高 62、圆角胶囊）。
 * 四个选项图标在上、文字在下；当前项背后有一块液态玻璃胶囊，
 * 切换时胶囊带轻微回弹滑过去。
 */
export default memo(({ items, activeId, onChange, style }: TabBarProps) => {
  const { colors, accent } = useIOSTheme()
  const [barWidth, setBarWidth] = useState(0)
  const [barHeight, setBarHeight] = useState(62)
  const index = Math.max(0, items.findIndex(item => item.id == activeId))
  const slide = useRef(new Animated.Value(index)).current
  const pulse = useRef(new Animated.Value(1)).current

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slide, {
        toValue: index,
        useNativeDriver: true,
        damping: 18,
        stiffness: 220,
        mass: 0.9,
      }),
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.92, duration: 110, useNativeDriver: true }),
        Animated.spring(pulse, { toValue: 1, useNativeDriver: true, damping: 16, stiffness: 260, mass: 0.8 }),
      ]),
    ]).start()
  }, [index, slide, pulse])

  const itemWidth = barWidth > 0 ? (barWidth - 8) / items.length : 0

  return (
    <View
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout
        if (Math.abs(width - barWidth) > 0.5) setBarWidth(width)
        if (Math.abs(height - barHeight) > 0.5) setBarHeight(height)
      }}
      style={[{
        height: barHeight,
        borderRadius: 999,
        overflow: 'hidden',
        padding: 4,
        flexDirection: 'row',
        backgroundColor: colors.tabBarBackground,
        borderWidth: 1,
        borderColor: colors.glassBorder,
      }, style]}
    >
      <GlassBlur radius={999} />
      {itemWidth > 0
        ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 4,
                top: 4,
                bottom: 4,
                width: itemWidth,
                borderRadius: 999,
                backgroundColor: colors.tabSelected,
                borderWidth: 1,
                borderColor: colors.glassHighlight,
                transform: [{
                  translateX: slide.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, itemWidth],
                  }),
                }, { scale: pulse }],
              }}
            />
          )
        : null}
      {
        items.map(item => {
          const active = item.id == activeId
          const color = active ? accent : colors.secondaryLabel
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (active) return
                onChange(item.id)
              }}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                height: '100%',
                borderRadius: 999,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              })}
            >
              <TabIcon name={item.icon} color={color} size={24} />
              <IOSText
                size={10.5}
                weight="600"
                color={color}
                numberOfLines={1}
                style={{ letterSpacing: 0 }}
              >{item.label}</IOSText>
            </Pressable>
          )
        })
      }
    </View>
  )
})
