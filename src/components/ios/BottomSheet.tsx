import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { iosPad, iosRadius, iosShadow } from '@/theme/ios/tokens'
import { useIsPad } from '@/utils/hooks'
import IOSText from './Text'
import GlassBlur from './GlassBlur'
import NativeGlass from './NativeGlass'
import { hasNativeGlassView, isLiquidGlassSupported } from '@/utils/nativeModules/liquidGlass'
import { acquirePageDragLock } from '@/navigation/pageDragLock'
import { setSheetOpen } from '@/navigation/sheetOpen'

export interface BottomSheetProps {
  visible: boolean
  onClose: () => void
  /** 标题（居中，20pt 粗体） */
  title?: string
  /** 标题下方的说明文字 */
  description?: string
  /** 自定义头部（传入后替代 title/description，例如左右布局的标题行） */
  header?: ReactNode
  /** 外部拖拽位移（用于下拉关闭）：会叠加到面板的进出场位移上 */
  dragY?: Animated.Value
  children: ReactNode
  /** 点击遮罩是否关闭，默认 true */
  dismissOnBackdrop?: boolean
  /** 底部内边距，默认 34（手机） */
  bottomInset?: number
  /** 面板展示完成（Modal onShow），可在这里聚焦输入框让键盘与面板同时出现 */
  onShow?: () => void
}

const CLOSE_DURATION = 200
/** 手机底部面板顶部圆角（比推入页小一档） */
const SHEET_RADIUS = iosRadius.sheetLarge

/**
 * iOS 底部面板（原型 .sheet）。
 * 圆角 22、顶部拖动条、点击遮罩关闭、弹出时遮罩淡入 + 面板上滑。
 * 使用原生 Modal transparent，方便和键盘一起移动。
 */
export default memo(({
  visible,
  onClose,
  title,
  description,
  header,
  dragY,
  children,
  dismissOnBackdrop = true,
  bottomInset = 34,
  onShow,
}: BottomSheetProps) => {
  const { colors, accent, spacing } = useIOSTheme()
  const t = useI18n()
  const { width: windowWidth } = useWindowDimensions()
  const isPad = useIsPad()
  const [mounted, setMounted] = useState(visible)
  const [sheetHeight, setSheetHeight] = useState(420)
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current
  // dragY 是 JS 驱动的值，和它相加的 anim 也必须走 JS 驱动
  const useNative = !dragY
  // 列表是原生 ScrollView，纵向手势会被它整个吃掉（JS 收不到 move），
  // 所以下拉关闭放在顶部拖动区（拖动条 + 标题），用 touch 事件跟手。
  const dragStartRef = useRef({ x: 0, y: 0 })
  const dragActiveRef = useRef(false)
  const handleDragTouchStart = useCallback((e: GestureResponderEvent) => {
    dragStartRef.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }
    dragActiveRef.current = false
  }, [])
  const handleDragTouchMove = useCallback((e: GestureResponderEvent) => {
    if (!dragY) return
    const dx = e.nativeEvent.pageX - dragStartRef.current.x
    const dy = e.nativeEvent.pageY - dragStartRef.current.y
    if (!dragActiveRef.current) {
      // 只在明确向下拖动时接管，避免和横向手势打架
      if (dy <= 4 || dy <= Math.abs(dx)) return
      dragActiveRef.current = true
    }
    dragY.setValue(Math.max(0, dy))
  }, [dragY])
  const handleDragTouchEnd = useCallback((e: GestureResponderEvent) => {
    if (!dragY || !dragActiveRef.current) return
    dragActiveRef.current = false
    const dy = e.nativeEvent.pageY - dragStartRef.current.y
    if (dy > 80) {
      onClose()
      return
    }
    Animated.spring(dragY, {
      toValue: 0,
      useNativeDriver: false,
      damping: 22,
      stiffness: 260,
      mass: 0.9,
    }).start()
  }, [dragY, onClose])

  // 面板里的列表滚动不能触发页面的下拉收起手势
  useEffect(() => {
    if (!visible) return
    return acquirePageDragLock()
  }, [visible])

  // 底部 Chrome 的让位：打开时立刻滑出屏幕下方；关闭时等面板收完、遮罩撤掉后再放开，
  // 这样迷你播放器 / 标签栏是从底部升上来，而不是在 Modal 撤掉的那一帧突然出现。
  //
  // chromeHeld 记录本面板是否已经占用了一次隐藏计数：释放要延后 200ms，
  // 这段时间里面板可能又被打开（取消释放即可），所以不能用 effect 的
  // cleanup 直接配对计数，否则计数会漏减或重复加。
  const chromeHeldRef = useRef(false)
  const chromeReleaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearChromeRelease = () => {
    if (chromeReleaseTimer.current == null) return
    clearTimeout(chromeReleaseTimer.current)
    chromeReleaseTimer.current = null
  }
  useEffect(() => {
    if (visible) {
      // 上一轮的释放还没执行就又被打开了：撤销释放，计数保持不变
      clearChromeRelease()
      if (!chromeHeldRef.current) {
        chromeHeldRef.current = true
        setSheetOpen(true)
      }
      return
    }
    // 关闭：等面板收起动画结束（Modal 撤掉）再把 Chrome 放回来
    if (!chromeHeldRef.current || chromeReleaseTimer.current != null) return
    chromeReleaseTimer.current = setTimeout(() => {
      chromeReleaseTimer.current = null
      chromeHeldRef.current = false
      setSheetOpen(false)
    }, CLOSE_DURATION)
  }, [visible])

  // 面板随页面一起卸载时兜底释放，避免计数永久停在 1、Chrome 再也回不来
  useEffect(() => () => {
    clearChromeRelease()
    if (!chromeHeldRef.current) return
    chromeHeldRef.current = false
    setSheetOpen(false)
  }, [])

  useEffect(() => {
    if (visible) {
      setMounted(true)
      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: useNative,
        damping: 22,
        stiffness: 260,
        mass: 0.9,
      }).start()
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: useNative,
      }).start(({ finished }) => {
        if (finished) setMounted(false)
      })
    }
  }, [anim, useNative, visible])

  const handleLayout = (e: LayoutChangeEvent) => {
    const height = e.nativeEvent.layout.height
    if (height > 0) setSheetHeight(height)
  }

  if (!mounted) return null

  // 平板：底部抽屉改为居中浮层卡片（原型 iPad 版 .sheet）
  const centered = isPad
  const useNativeGlass = isLiquidGlassSupported && hasNativeGlassView
  const sheetWidth = Math.min(iosPad.sheetWidth, windowWidth - 48)
  const raisedShadow = centered ? iosShadow.raised : null

  const baseTranslateY = centered
    ? anim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] })
    : anim.interpolate({
      inputRange: [0, 1],
      outputRange: [sheetHeight, 0],
    })
  const translateY = dragY ? Animated.add(baseTranslateY, dragY) : baseTranslateY
  const scale = centered
    ? anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] })
    : undefined

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onClose}
      onShow={onShow}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: anim }]}>
          <GlassBlur radius={0} />
          <Pressable
            style={{ flex: 1, backgroundColor: colors.overlay }}
            onPress={dismissOnBackdrop ? onClose : undefined}
            accessibilityRole="button"
          />
        </Animated.View>
        <KeyboardAvoidingView
          behavior="padding"
          pointerEvents="box-none"
          style={{ flex: 1, justifyContent: centered ? 'center' : 'flex-end' }}
        >
          <Animated.View
            onLayout={handleLayout}
            style={{
              transform: scale ? [{ translateY }, { scale }] : [{ translateY }],
              alignSelf: centered ? 'center' : 'stretch',
              width: centered ? sheetWidth : undefined,
              backgroundColor: useNativeGlass ? 'transparent' : colors.sheetBackground,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingTop: spacing.sm,
              paddingHorizontal: centered ? spacing.xxl : spacing.xl,
              paddingBottom: centered ? 18 : bottomInset,
              ...(centered
                ? {
                    borderRadius: iosPad.sheetRadius,
                    maxHeight: '92%',
                    ...raisedShadow,
                  }
                : null),
            }}
          >
            {useNativeGlass
              ? (
                  <NativeGlass
                    effect="regular"
                    cornerRadius={centered ? iosPad.sheetRadius : SHEET_RADIUS}
                    topCornersOnly={!centered}
                  />
                )
              : null}
            <View
              onTouchStart={dragY ? handleDragTouchStart : undefined}
              onTouchMove={dragY ? handleDragTouchMove : undefined}
              onTouchEnd={dragY ? handleDragTouchEnd : undefined}
              onTouchCancel={dragY ? handleDragTouchEnd : undefined}
            >
              {!centered
                ? (
                    <View style={{ alignItems: 'center', paddingVertical: 6 }}>
                      <View style={{
                        width: 36,
                        height: 5,
                        borderRadius: 3,
                        backgroundColor: colors.tertiaryLabel,
                      }} />
                    </View>
                  )
                : null}
              {
                header ?? (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {title
                        ? (
                            <IOSText
                              variant="title3"
                              weight="700"
                              numberOfLines={1}
                              style={{ flex: 1, letterSpacing: 0.2 }}
                            >{title}</IOSText>
                          )
                        : <View style={{ flex: 1 }} />}
                      <Pressable
                        onPress={onClose}
                        accessibilityRole="button"
                        hitSlop={10}
                        style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1, paddingLeft: spacing.sm })}
                      >
                        <IOSText variant="body" color={accent}>{t('cancel')}</IOSText>
                      </Pressable>
                    </View>
                    {description
                      ? (
                          <IOSText
                            variant="footnote"
                            color={colors.secondaryLabel}
                            style={{ marginTop: spacing.sm }}
                          >{description}</IOSText>
                        )
                      : null}
                  </>
                )
              }
            </View>
            {/* flexShrink 让超高的内容（如登录表单）在卡片 maxHeight 内可滚动，而不是被裁掉 */}
            <View style={{ marginTop: (header ?? title) ? spacing.md : spacing.sm, flexShrink: 1 }}>{children}</View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
})
