import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosPad, iosShadow } from '@/theme/ios/tokens'
import { useIsPad } from '@/utils/hooks'
import IOSText from './Text'
import GlassBlur from './GlassBlur'
import { acquirePageDragLock } from '@/navigation/pageDragLock'

export interface BottomSheetProps {
  visible: boolean
  onClose: () => void
  /** 标题（居中，20pt 粗体） */
  title?: string
  /** 标题下方的说明文字 */
  description?: string
  /** 自定义头部（传入后替代 title/description，例如左右布局的标题行） */
  header?: ReactNode
  children: ReactNode
  /** 点击遮罩是否关闭，默认 true */
  dismissOnBackdrop?: boolean
  /** 面板展示完成（Modal onShow），可在这里聚焦输入框让键盘与面板同时出现 */
  onShow?: () => void
}

const CLOSE_DURATION = 200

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
  children,
  dismissOnBackdrop = true,
  onShow,
}: BottomSheetProps) => {
  const { colors, spacing } = useIOSTheme()
  const { width: windowWidth } = useWindowDimensions()
  const isPad = useIsPad()
  const [mounted, setMounted] = useState(visible)
  const [sheetHeight, setSheetHeight] = useState(420)
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current

  // 面板里的列表滚动不能触发页面的下拉收起手势
  useEffect(() => {
    if (!visible) return
    return acquirePageDragLock()
  }, [visible])

  useEffect(() => {
    if (visible) {
      setMounted(true)
      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 22,
        stiffness: 260,
        mass: 0.9,
      }).start()
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false)
      })
    }
  }, [anim, visible])

  const handleLayout = (e: LayoutChangeEvent) => {
    const height = e.nativeEvent.layout.height
    if (height > 0) setSheetHeight(height)
  }

  if (!mounted) return null

  // 平板：底部抽屉改为居中浮层卡片（原型 iPad 版 .sheet）
  const centered = isPad
  const sheetWidth = Math.min(iosPad.sheetWidth, windowWidth - 48)
  const raisedShadow = centered ? iosShadow.raised : null

  const translateY = centered
    ? anim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] })
    : anim.interpolate({
      inputRange: [0, 1],
      outputRange: [sheetHeight, 0],
    })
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
              backgroundColor: colors.sheetBackground,
              borderTopLeftRadius: 36,
              borderTopRightRadius: 36,
              paddingTop: spacing.sm,
              paddingHorizontal: centered ? spacing.xxl : spacing.xl,
              paddingBottom: centered ? 18 : 34,
              ...(centered
                ? {
                    borderRadius: iosPad.sheetRadius,
                    maxHeight: '92%',
                    ...raisedShadow,
                  }
                : null),
            }}
          >
            {!centered
              ? (
                  <View style={{ alignItems: 'center', marginBottom: 14 }}>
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
                  {title
                    ? (
                        <IOSText
                          variant="title3"
                          weight="700"
                          align="center"
                          numberOfLines={1}
                          style={{ letterSpacing: 0.2 }}
                        >{title}</IOSText>
                      )
                    : null}
                  {description
                    ? (
                        <IOSText
                          variant="footnote"
                          color={colors.secondaryLabel}
                          align="center"
                          style={{ marginTop: spacing.sm, paddingHorizontal: spacing.xs }}
                        >{description}</IOSText>
                      )
                    : null}
                </>
              )
            }
            {/* flexShrink 让超高的内容（如登录表单）在卡片 maxHeight 内可滚动，而不是被裁掉 */}
            <View style={{ marginTop: (header ?? title) ? spacing.lg : spacing.sm, flexShrink: 1 }}>{children}</View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
})
