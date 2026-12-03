import { useState, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { Animated, View, TouchableOpacity } from 'react-native'

import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import { scaleSizeH } from '@/utils/pixelRatio'
import { useBottomOverlayInset } from '@/components/common/BottomOverlayInset'

export type SelectMode = 'single' | 'range'

export const MULTI_SELECT_BAR_HEIGHT = scaleSizeH(52)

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

/**
 * 在线列表（搜索 / 歌单 / 排行榜 / 推荐）多选时的底部操作条。
 * 只放对歌曲的操作（播放 / 稍后播放 / 添加到）+ 全选 / 取消，
 * 「单选 / 区间」这类选择模式开关对普通用户没有意义，已移除。
 */
export default forwardRef<MultipleModeBarType, MultipleModeBarProps>(({
  selectedCount,
  onPlaySelected,
  onPlayLaterSelected,
  onAddSelected,
  onSelectAll,
  onExitSelectMode,
}, ref) => {
  const [visible, setVisible] = useState(false)
  const [animatePlayed, setAnimatPlayed] = useState(true)
  const animFade = useRef(new Animated.Value(0)).current
  const animTranslateY = useRef(new Animated.Value(0)).current
  const [isSelectAll, setIsSelectAll] = useState(false)
  const theme = useTheme()
  // 首页的迷你播放器与标签栏是绝对定位浮在内容之上的，操作条要抬到它们上面才看得到；
  // 歌单详情这类推入页面的播放条在文档流里（内容区已经让出了高度），这里必须是 0，
  // 否则操作条会被抬到屏幕中间。所以只读外壳实测的浮层高度，不回退设计令牌。
  const bottomInset = Math.max(0, useBottomOverlayInset())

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
    setVisible(true)
    setAnimatPlayed(false)
    requestAnimationFrame(() => {
      animTranslateY.setValue(20)

      Animated.parallel([
        Animated.timing(animFade, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(animTranslateY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setAnimatPlayed(true)
      })
    })
  }, [animFade, animTranslateY])

  const handleHide = useCallback(() => {
    setAnimatPlayed(false)
    Animated.parallel([
      Animated.timing(animFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(animTranslateY, {
        toValue: 20,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(finished => {
      if (!finished) return
      setVisible(false)
      setAnimatPlayed(true)
    })
  }, [animFade, animTranslateY])

  const animaStyle = useMemo(() => ({
    ...styles.container,
    bottom: bottomInset,
    height: MULTI_SELECT_BAR_HEIGHT,
    backgroundColor: theme['c-content-background'],
    borderTopColor: theme['c-border-background'],
    opacity: animFade,
    transform: [
      { translateY: animTranslateY },
    ],
  }), [animFade, animTranslateY, theme, bottomInset])

  const handleSelectAll = useCallback(() => {
    const selectAll = !isSelectAll
    setIsSelectAll(selectAll)
    onSelectAll(selectAll)
  }, [isSelectAll, onSelectAll])

  const component = useMemo(() => {
    const disabled = !selectedCount
    return (
      <Animated.View style={animaStyle}>
        <Text size={12} color={theme['c-font-label']} numberOfLines={1} style={styles.count}>
          {selectedCount
            ? global.i18n.t('list_select_count', { num: selectedCount })
            : global.i18n.t('list_select_none')}
        </Text>
        <View style={styles.spacer} />
        <TouchableOpacity disabled={disabled} onPress={onPlaySelected} style={[styles.btn, disabled ? styles.btnDisabled : null]}>
          <Text size={13} color={theme['c-primary']}>{global.i18n.t('play')}</Text>
        </TouchableOpacity>
        <TouchableOpacity disabled={disabled} onPress={onPlayLaterSelected} style={[styles.btn, disabled ? styles.btnDisabled : null]}>
          <Text size={13} color={theme['c-primary']}>{global.i18n.t('play_later')}</Text>
        </TouchableOpacity>
        <TouchableOpacity disabled={disabled} onPress={onAddSelected} style={[styles.btn, disabled ? styles.btnDisabled : null]}>
          <Text size={13} color={theme['c-primary']}>{global.i18n.t('add_to')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSelectAll} style={styles.btn}>
          <Text size={13} color={theme['c-font']}>{global.i18n.t(isSelectAll ? 'list_select_unall' : 'list_select_all')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onExitSelectMode} style={styles.btn}>
          <Text size={13} color={theme['c-font']}>{global.i18n.t('list_select_cancel')}</Text>
        </TouchableOpacity>
      </Animated.View>
    )
  }, [animaStyle, theme, selectedCount, onPlaySelected, onPlayLaterSelected, onAddSelected, handleSelectAll, isSelectAll, onExitSelectMode])

  return !visible && animatePlayed ? null : component
})

const styles = createStyle({
  container: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 4,
    borderTopWidth: 1,
  },
  count: {
    marginRight: 4,
    // 手机宽度下「已选 133 首」这种三位数计数不能再把右边按钮挤出去
    flexShrink: 1,
  },
  spacer: {
    flex: 1,
  },
  btn: {
    paddingHorizontal: 7,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.4,
  },
})
