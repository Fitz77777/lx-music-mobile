import { useCallback, useEffect, useMemo, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { Animated, Pressable, View } from 'react-native'

import { useI18n } from '@/lang'
import GlassSurface from '@/components/ios/Glass'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useIsPad } from '@/utils/hooks'
import { iosPad } from '@/theme/ios/tokens'
import { setFloatingChromeHidden } from '@/components/player/chromeVisibility'

export type SelectMode = 'single' | 'range'

/** 底部批量操作条占用高度（条目本身 + 与屏幕底边的间距） */
export const MULTI_SELECT_BAR_HEIGHT = 83

/** 顶部多选栏高度（列表按它计算锚点，避免盖住所选行） */
export const MULTI_SELECT_TOP_HEIGHT = 44
/** 顶部多选栏与所选行之间的间距 */
export const MULTI_SELECT_TOP_GAP = 8

const BATCH_HEIGHT = 62
const BATCH_GAP = 21
/** 顶部多选栏距离列表容器（或安全区）的最小间距 */
const TOP_MIN_GAP = 6

export interface MultipleModeBarProps {
  /** 当前已选数量（0 时操作项置灰） */
  selectedCount: number
  onPlaySelected: () => void
  onPlayLaterSelected: () => void
  onAddSelected: () => void
  /** 传入后在末尾追加「移除」（本地歌单等需要从当前列表删除的场景） */
  onRemoveSelected?: () => void
  onSelectAll: (isAll: boolean) => void
  onExitSelectMode: () => void
  /**
   * 多选时列表需要为顶部工具条预留的高度（多选结束后回调 0）。
   * 列表把它加到 contentContainerStyle 的 paddingTop，避免工具条压住前几行。
   */
  onTopInsetChange?: (inset: number) => void
}
export interface MultipleModeBarType {
  show: () => void
  setIsSelectAll: (isAll: boolean) => void
  exitSelectMode: () => void
}

interface BatchAction {
  key: string
  label: string
  icon: string
  danger?: boolean
  onPress: () => void
}

/**
 * 多选模式的两条玻璃条（对应原型 `.selbar` + `.batch`）：
 *
 * - 顶部吸顶胶囊：全选 / 已选 N 首 / 完成，进入多选后从上方淡入；
 * - 底部批量胶囊：播放 / 稍后播放 / 添加到，从下方弹入并顶替迷你播放器。
 *
 * 进入多选时整块底部 Chrome（迷你播放器 + 标签栏）会让位，退出后恢复。
 */
export default forwardRef<MultipleModeBarType, MultipleModeBarProps>(({
  selectedCount,
  onPlaySelected,
  onPlayLaterSelected,
  onAddSelected,
  onRemoveSelected,
  onSelectAll,
  onExitSelectMode,
  onTopInsetChange,
}, ref) => {
  const t = useI18n()
  const { accent, colors } = useIOSTheme()
  const insets = useSafeAreaInsets()
  // 平板的播放条是横跨内容区底部的常驻浮层，批量操作条要落在它上方（原型 bottom 104）
  const isPad = useIsPad()
  const batchBottom = isPad ? iosPad.playerBarHeight + iosPad.playerBarInset + 10 : BATCH_GAP
  const [visible, setVisible] = useState(false)
  const [mounted, setMounted] = useState(false)
  const animShow = useRef(new Animated.Value(0)).current
  const [isSelectAll, setIsSelectAll] = useState(false)
  const rootRef = useRef<View>(null)
  // 顶部栏的 top：列表容器贴屏幕顶时要让开状态栏，容器本身已在状态栏下方时贴顶即可
  const [minTop, setMinTop] = useState(insets.top + TOP_MIN_GAP)

  const measureMinTop = useCallback(() => {
    rootRef.current?.measureInWindow((_x, y) => {
      const top = Math.max(TOP_MIN_GAP, insets.top + TOP_MIN_GAP - y)
      setMinTop(prev => Math.abs(prev - top) > 0.5 ? top : prev)
    })
  }, [insets.top])

  useEffect(() => {
    if (!mounted) return
    // 等一帧再测，确保工具条和列表容器都完成布局
    measureMinTop()
    const raf = requestAnimationFrame(measureMinTop)
    return () => { cancelAnimationFrame(raf) }
  }, [mounted, measureMinTop])

  // 把「工具条实际占用的高度」告诉列表，列表据此在顶部留出空间
  useEffect(() => {
    onTopInsetChange?.(visible ? minTop + MULTI_SELECT_TOP_HEIGHT + MULTI_SELECT_TOP_GAP : 0)
  }, [visible, minTop, onTopInsetChange])

  // 组件卸载（例如多选中直接滑走）时清掉预留，避免列表顶部一直空一块
  useEffect(() => {
    if (!mounted) return
    return () => { onTopInsetChange?.(0) }
  }, [mounted, onTopInsetChange])

  useImperativeHandle(ref, () => ({
    show() {
      handleShow()
    },
    setIsSelectAll(isAll) {
      setIsSelectAll(isAll)
    },
    exitSelectMode() {
      handleHide()
    },
  }))

  const handleShow = useCallback(() => {
    setMounted(true)
    setVisible(true)
    setFloatingChromeHidden(true)
    animShow.setValue(0)
    requestAnimationFrame(() => {
      Animated.spring(animShow, {
        toValue: 1,
        useNativeDriver: false,
        damping: 18,
        stiffness: 220,
        mass: 0.9,
      }).start()
    })
  }, [animShow])

  const handleHide = useCallback(() => {
    setVisible(false)
    Animated.timing(animShow, {
      toValue: 0,
      duration: 180,
      useNativeDriver: false,
    }).start(finished => {
      if (!finished) return
      setMounted(false)
      setFloatingChromeHidden(false)
    })
  }, [animShow])

  // 页面被卸载（例如在多选中滑动返回）时也要把 Chrome 还回去
  useEffect(() => {
    return () => {
      setFloatingChromeHidden(false)
    }
  }, [])

  const handleSelectAll = useCallback(() => {
    const selectAll = !isSelectAll
    setIsSelectAll(selectAll)
    onSelectAll(selectAll)
  }, [isSelectAll, onSelectAll])

  const actions = useMemo<BatchAction[]>(() => {
    const items: BatchAction[] = [
      { key: 'play', label: t('play'), icon: 'play', onPress: onPlaySelected },
      { key: 'later', label: t('play_later'), icon: 'music_time', onPress: onPlayLaterSelected },
      { key: 'add', label: t('add_to_short'), icon: 'add-music', onPress: onAddSelected },
    ]
    if (onRemoveSelected) items.push({ key: 'remove', label: t('delete'), icon: 'minus-box', danger: true, onPress: onRemoveSelected })
    return items
  }, [t, onPlaySelected, onPlayLaterSelected, onAddSelected, onRemoveSelected])

  if (!mounted) return null

  const disabled = !selectedCount
  const countLabel = selectedCount
    ? t('list_select_count', { num: selectedCount })
    : t('list_select_none')

  // 顶部栏固定在列表容器顶部（跟随滚动保持悬浮），列表自己留出对应高度，互不遮挡
  const topBarTop = minTop

  return (
    <View
      ref={rootRef}
      // 根视图不能被折叠，否则 measureInWindow 拿不到真实的窗口坐标
      collapsable={false}
      pointerEvents="box-none"
      onLayout={measureMinTop}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
    >
      {/* 顶部多选胶囊：全选 / 已选数量 / 完成 */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={{
          position: 'absolute',
          left: 14,
          right: 14,
          top: topBarTop,
          opacity: animShow,
          transform: [
            { translateY: animShow.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
          ],
        }}
      >
        <GlassSurface
          radius={999}
          intensity="regular"
          androidBlur
          shadow="float"
          style={{ height: MULTI_SELECT_TOP_HEIGHT }}
          contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}
        >
          <Pressable
            onPress={handleSelectAll}
            hitSlop={6}
            accessibilityRole="button"
            style={({ pressed }) => [{
              height: 32,
              paddingHorizontal: 10,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
            }, pressed ? { backgroundColor: colors.press } : null]}
          >
            <IOSText size={14} weight="600" color={accent} allowFontScaling={false}>
              {t(isSelectAll ? 'list_select_unall' : 'list_select_all')}
            </IOSText>
          </Pressable>
          <IOSText
            size={13}
            weight="600"
            numberOfLines={1}
            allowFontScaling={false}
            style={{ flex: 1, textAlign: 'center' }}
          >{countLabel}</IOSText>
          <Pressable
            onPress={onExitSelectMode}
            hitSlop={6}
            accessibilityRole="button"
            style={({ pressed }) => [{
              height: 32,
              paddingHorizontal: 10,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
            }, pressed ? { backgroundColor: colors.press } : null]}
          >
            <IOSText size={14} weight="600" color={accent} allowFontScaling={false}>
              {t('done')}
            </IOSText>
          </Pressable>
        </GlassSurface>
      </Animated.View>

      {/* 底部批量操作胶囊：播放 / 稍后播放 / 添加到 */}
      <Animated.View
        pointerEvents={visible ? 'box-none' : 'none'}
        style={{
          position: 'absolute',
          left: BATCH_GAP,
          right: BATCH_GAP,
          bottom: batchBottom,
          opacity: animShow,
          transform: [
            { translateY: animShow.interpolate({ inputRange: [0, 1], outputRange: [BATCH_HEIGHT + 20, 0] }) },
            { scale: animShow.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
          ],
        }}
      >
        <GlassSurface
          radius={999}
          intensity="regular"
          androidBlur
          shadow="float"
          style={{ height: BATCH_HEIGHT }}
          contentStyle={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-around',
            paddingHorizontal: 10,
          }}
        >
          {actions.map(action => (
            <Pressable
              key={action.key}
              disabled={disabled}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [{
                width: 72,
                height: 50,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: disabled ? 0.38 : 1,
              }, pressed ? { backgroundColor: colors.press } : null]}
            >
              <IOSIcon name={action.icon} size={21} color={action.danger ? accent : colors.label} />
              <IOSText
                size={10}
                weight="600"
                color={action.danger ? accent : colors.secondaryLabel}
                numberOfLines={1}
                allowFontScaling={false}
                style={{ marginTop: 3, lineHeight: 12 }}
              >{action.label}</IOSText>
            </Pressable>
          ))}
        </GlassSurface>
      </Animated.View>
    </View>
  )
})
