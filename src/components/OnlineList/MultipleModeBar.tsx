import { useCallback, useEffect, useMemo, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { Animated, Pressable } from 'react-native'

import { useI18n } from '@/lang'
import GlassSurface from '@/components/ios/Glass'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { setFloatingChromeHidden } from '@/components/player/chromeVisibility'

export type SelectMode = 'single' | 'range'

/** 底部批量操作条占用高度（条目本身 + 与屏幕底边的间距） */
export const MULTI_SELECT_BAR_HEIGHT = 83

const TOP_BAR_HEIGHT = 44
const BATCH_HEIGHT = 62
const BATCH_GAP = 21

export interface MultipleModeBarProps {
  /** 当前已选数量（0 时操作项置灰） */
  selectedCount: number
  onPlaySelected: () => void
  onPlayLaterSelected: () => void
  onAddSelected: () => void
  onSelectAll: (isAll: boolean) => void
  onExitSelectMode: () => void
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
  onSelectAll,
  onExitSelectMode,
}, ref) => {
  const t = useI18n()
  const { accent, colors } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const [visible, setVisible] = useState(false)
  const [mounted, setMounted] = useState(false)
  const animShow = useRef(new Animated.Value(0)).current
  const [isSelectAll, setIsSelectAll] = useState(false)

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
        useNativeDriver: true,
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
      useNativeDriver: true,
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

  const actions = useMemo<BatchAction[]>(() => [
    { key: 'play', label: t('play'), icon: 'play', onPress: onPlaySelected },
    { key: 'later', label: t('play_later'), icon: 'music_time', onPress: onPlayLaterSelected },
    { key: 'add', label: t('add_to_short'), icon: 'add-music', onPress: onAddSelected },
  ], [t, onPlaySelected, onPlayLaterSelected, onAddSelected])

  if (!mounted) return null

  const disabled = !selectedCount
  const countLabel = selectedCount
    ? t('list_select_count', { num: selectedCount })
    : t('list_select_none')

  return (
    <>
      {/* 顶部吸顶胶囊：全选 / 已选数量 / 完成 */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={{
          position: 'absolute',
          left: 14,
          right: 14,
          top: insets.top + 6,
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
          style={{ height: TOP_BAR_HEIGHT }}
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
          bottom: BATCH_GAP,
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
    </>
  )
})
