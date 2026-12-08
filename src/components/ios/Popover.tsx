import { Fragment, memo, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type View as ViewType } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { hasNativeGlassView, isLiquidGlassSupported } from '@/utils/nativeModules/liquidGlass'
import NativeGlass from './NativeGlass'
import IOSIcon from './Icon'
import IOSText from './Text'

export interface IOSPopoverItem {
  key: string
  label: string
  /** 次要说明文字（如版本号、状态） */
  description?: string
  /** 左侧圆点颜色，不传则不显示圆点 */
  color?: string
  /** 当前选中项（高亮文字 + 右侧打勾） */
  selected?: boolean
  /** 该项之前插入一条分隔线 */
  dividerBefore?: boolean
  /** 右侧线性图标（原型 .ctx-item），context 变体使用 */
  icon?: string
  /** 禁用项：置灰且不可点击 */
  disabled?: boolean
}

export interface IOSPopoverProps {
  visible: boolean
  onClose: () => void
  /** 触发元素，用于定位（右对齐到它的右下角） */
  anchorRef?: RefObject<ViewType>
  /** 已知锚点矩形时可直接传入（例如歌曲行的三点按钮测量结果），优先于 anchorRef */
  anchorRect?: { x: number, y: number, width: number, height: number } | null
  items?: IOSPopoverItem[]
  onSelect?: (key: string) => void
  /** 自定义内容，传入时忽略 items */
  children?: ReactNode
  minWidth?: number
  /** popover：带内边距的圆角气泡；context：原型 .ctx-menu 的窄面板（无内边距、通宽行、右侧图标） */
  variant?: 'popover' | 'context'
  /** 空间足够时优先向上弹出（播放页底部按钮） */
  preferUp?: boolean
}

const MARGIN = 14
const ANCHOR_GAP = 6
const ARROW_SAFE_BOTTOM = 34
const OPEN_DURATION = 280
const CLOSE_DURATION = 160
const ROW_HEIGHT = 38

interface Rect { x: number, y: number, width: number, height: number }
interface Size { width: number, height: number }
interface Position { left: number, top: number }

/**
 * iOS 锚点弹出菜单（原型 .src-pop）。
 * 贴在触发元素下方，下方放不下时向上翻；右对齐触发元素，左侧放不下改左对齐。
 */
export default memo(({
  visible,
  onClose,
  anchorRef,
  anchorRect,
  items,
  onSelect,
  children,
  minWidth = 164,
  variant = 'popover',
  preferUp = false,
}: IOSPopoverProps) => {
  const { colors, accent, radius, hairline, shadow, isDark } = useIOSTheme()
  const insets = useSafeAreaInsets()
  // 菜单不能顶到系统状态栏下面
  const minTop = Math.max(MARGIN, (insets.top ?? 0) + 8)
  const { width: windowWidth, height: windowHeight } = useWindowDimensions()
  const isContext = variant == 'context'
  const [mounted, setMounted] = useState(visible)
  const [anchor, setAnchor] = useState<Rect | null>(null)
  const [size, setSize] = useState<Size | null>(null)
  const [position, setPosition] = useState<Position | null>(null)
  const anim = useRef(new Animated.Value(0)).current
  // 已为本次打开播放过入场动画：尺寸二次测量时不要重复启动
  const enteredRef = useRef(false)

  useEffect(() => {
    if (visible) setMounted(true)
    else {
      enteredRef.current = false
      Animated.timing(anim, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false)
          setAnchor(null)
          setSize(null)
          setPosition(null)
        }
      })
    }
  }, [anim, visible])

  // 打开时测量锚点位置（或直接使用调用方传入的矩形）
  useEffect(() => {
    if (!visible) return
    anim.setValue(0)
    setMounted(true)
    setSize(null)
    setPosition(null)
    if (anchorRect) {
      setAnchor(anchorRect)
      return
    }
    setAnchor(null)
    const id = requestAnimationFrame(() => {
      anchorRef?.current?.measureInWindow((x, y, w, h) => {
        if (!w && !h) return
        setAnchor({ x, y, width: w, height: h })
      })
    })
    return () => { cancelAnimationFrame(id) }
  }, [anchorRect, anim, anchorRef, visible])

  // 尺寸和锚点都就绪后再定位，避免从错误位置滑入
  useEffect(() => {
    if (!visible || !anchor || !size) return
    const maxWidth = windowWidth - MARGIN * 2
    const popWidth = Math.min(size.width, maxWidth)

    // 水平：优先与触发元素右对齐；左边放不下就改左对齐
    let left = anchor.x + anchor.width - popWidth
    if (left < MARGIN) left = Math.max(MARGIN, anchor.x)
    left = Math.min(left, windowWidth - popWidth - MARGIN)

    // 垂直：默认贴在下方，放不下就向上翻；preferUp 时空间足够就优先向上
    const belowTop = anchor.y + anchor.height + ANCHOR_GAP
    const aboveTop = anchor.y - size.height - ANCHOR_GAP
    let top = preferUp
      ? (aboveTop >= minTop ? aboveTop : belowTop)
      : (belowTop + size.height > windowHeight - ARROW_SAFE_BOTTOM ? aboveTop : belowTop)
    // 夹到安全范围内：菜单比上下可用空间都高时（歌单歌曲菜单项较多）也能完整显示
    const maxTop = Math.max(minTop, windowHeight - ARROW_SAFE_BOTTOM - size.height)
    top = Math.max(minTop, Math.min(top, maxTop))

    setPosition({ left, top })
    // 原型 .ctx 的入场：translateY(8) scale(.96) → 归位，280ms 缓出。
    // 用 timing 而不是 spring：spring 在尺寸反复测量时会被反复重置，
    // 表现为菜单打开后还在极慢地「长」大。
    if (enteredRef.current) return
    enteredRef.current = true
    Animated.timing(anim, {
      toValue: 1,
      duration: OPEN_DURATION,
      easing: Easing.bezier(0.32, 0.72, 0, 1),
      useNativeDriver: true,
    }).start()
  }, [anchor, anim, minTop, preferUp, size, visible, windowHeight, windowWidth])

  if (!mounted) return null

  const useNativeGlass = isLiquidGlassSupported && hasNativeGlassView
  const popoverRadius = isContext ? 22 : 26
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] })
  // 缩放围绕右上角：translate 补偿中心缩放造成的偏移（(1-0.96)/2 = 0.04… 此处取 0.02）
  const originX = anim.interpolate({ inputRange: [0, 1], outputRange: [size ? size.width * 0.02 : 0, 0] })
  const originY = anim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] })

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={{ flex: 1 }}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="close"
        />
        <Animated.View
          onLayout={e => {
            const { width, height } = e.nativeEvent.layout
            if (!width || !height) return
            setSize(prev => (prev && prev.width == width && prev.height == height ? prev : { width, height }))
          }}
          style={{
            position: 'absolute',
            left: position?.left ?? -9999,
            top: position?.top ?? -9999,
            minWidth,
            maxWidth: windowWidth - MARGIN * 2,
            maxHeight: windowHeight - MARGIN * 2 - ARROW_SAFE_BOTTOM,
            padding: isContext ? 0 : 7,
            borderRadius: popoverRadius,
            // 原生玻璃时底色透明、父级不裁剪（父视图遮罩会让材质失效），
            // 圆角交给 NativeGlass，滚动内容另有裁剪容器
            backgroundColor: useNativeGlass
              ? 'transparent'
              : isContext
                ? (isDark ? '#1C1C1E' : '#FFFFFF')
                : isDark ? '#2C2C2E' : '#FFFFFF',
            borderWidth: useNativeGlass ? 0 : isContext ? 0 : hairline,
            borderColor: colors.rowSeparator,
            overflow: useNativeGlass ? 'visible' : 'hidden',
            elevation: isContext ? 10 : 12,
            ...shadow.raised,
            opacity: isContext ? 1 : anim,
            transform: [{ translateX: originX }, { translateY: originY }, { scale }],
          }}
        >
          {useNativeGlass
            ? <NativeGlass effect="regular" cornerRadius={popoverRadius} />
            : null}
          <View style={useNativeGlass ? { borderRadius: popoverRadius, overflow: 'hidden' } : null}>
          <ScrollView
            style={{ flexGrow: 0 }}
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
          >
            {children ?? items?.map((item, index) => (
              <Fragment key={item.key}>
                {item.dividerBefore
                  ? (
                      <View style={{
                        height: hairline,
                        backgroundColor: colors.rowSeparator,
                        marginVertical: 4,
                        marginHorizontal: 8,
                      }} />
                    )
                  : null}
                <Pressable
                  onPress={() => { onSelect?.(item.key) }}
                  disabled={item.disabled}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    minHeight: isContext ? 46 : ROW_HEIGHT,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 9,
                    paddingHorizontal: isContext ? 16 : 10,
                    paddingVertical: isContext ? 0 : 6,
                    borderRadius: isContext ? 0 : radius.control,
                    borderTopWidth: isContext && index > 0 && !item.dividerBefore ? hairline : 0,
                    borderTopColor: colors.separator,
                    backgroundColor: pressed && !item.disabled ? colors.tertiaryFill : 'transparent',
                    opacity: item.disabled ? 0.38 : 1,
                  })}
                >
                  {item.color
                    ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} />
                    : null}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <IOSText
                      variant="subheadline"
                      weight={item.selected ? '600' : '400'}
                      color={item.disabled ? colors.tertiaryLabel : item.selected ? accent : colors.label}
                      numberOfLines={1}
                    >{item.label}</IOSText>
                    {item.description
                      ? (
                          <IOSText
                            variant="caption1"
                            color={colors.secondaryLabel}
                            numberOfLines={1}
                            style={{ marginTop: 1 }}
                          >{item.description}</IOSText>
                        )
                      : null}
                  </View>
                  {isContext && item.icon
                    ? (
                        <IOSIcon
                          name={item.icon}
                          size={18}
                          color={item.disabled ? colors.quaternaryLabel : item.selected ? accent : colors.secondaryLabel}
                        />
                      )
                    : item.selected && !isContext
                      ? <IOSIcon name="checkbox-marked" size={15} color={accent} />
                      : null}
                </Pressable>
              </Fragment>
            ))}
          </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
})
