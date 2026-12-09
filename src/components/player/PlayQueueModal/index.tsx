import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import {
  Animated, FlatList, Pressable, View,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'

import Image from '@/components/common/Image'
import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSText from '@/components/ios/Text'
import { hasNativeGlassView, isLiquidGlassSupported } from '@/utils/nativeModules/liquidGlass'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { usePlayInfo } from '@/store/player/hook'
import { playList } from '@/core/player/player'
import { getList } from '@/core/player/playInfo'
import { getIndexColumnWidth } from '@/utils/tools'

const ITEM_HEIGHT = 56
const LIST_MAX_HEIGHT = 430

const ListItem = memo(({ item, index, active, indexWidth, onPress }: {
  item: LX.Music.MusicInfo
  index: number
  active: boolean
  /** 序号列宽度：按队列总长度预留，避免三位数被挤成竖排 */
  indexWidth: number
  onPress: (index: number) => void
}) => {
  const t = useI18n()
  const { colors, accent, withAlpha } = useIOSTheme()

  return (
    <Pressable
      onPress={() => { onPress(index) }}
      style={({ pressed }) => ({
        height: ITEM_HEIGHT,
        marginHorizontal: 6,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        gap: 11,
        backgroundColor: active
          ? withAlpha(accent, 0.1)
          : pressed
            ? colors.tertiaryFill
            : 'transparent',
      })}
    >
      <IOSText
        variant="caption1"
        color={colors.tertiaryLabel}
        numberOfLines={1}
        allowFontScaling={false}
        style={{ width: indexWidth, textAlign: 'center' }}
      >{index + 1}</IOSText>
      <Image
        url={item.meta.picUrl}
        style={{
          width: 38,
          height: 38,
          borderRadius: 8,
          backgroundColor: colors.tertiaryFill,
        }}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <IOSText
          variant="subheadline"
          weight="500"
          color={colors.label}
          numberOfLines={1}
        >{item.name}</IOSText>
        <IOSText variant="caption1" color={colors.secondaryLabel} numberOfLines={1} style={{ marginTop: 2 }}>
          {item.singer}
        </IOSText>
      </View>
      {item.interval
        ? <IOSText variant="caption1" color={colors.tertiaryLabel}>{item.interval}</IOSText>
        : null}
      {active
        ? <IOSText variant="caption1" color={accent} style={{ marginLeft: 6 }}>{t('playing')}</IOSText>
        : null}
    </Pressable>
  )
}, (prev, next) => {
  return prev.item === next.item && prev.index === next.index && prev.active === next.active && prev.indexWidth === next.indexWidth
})

const Separator = () => {
  const { colors, hairline } = useIOSTheme()
  // 与当前播放行的圆角高亮同宽，细线不会比高亮背景更宽
  return <View style={{ height: hairline, marginHorizontal: 6, backgroundColor: colors.rowSeparator }} />
}

export interface PlayQueueModalType {
  show: () => void
}

/** iOS 播放队列：底部面板（原型 #queueSheet），点击歌曲直接切歌 */
export default forwardRef<PlayQueueModalType, {}>((props, ref) => {
  const t = useI18n()
  const { colors, spacing } = useIOSTheme()
  const [visible, setVisible] = useState(false)
  // 列表在顶部时关掉原生滚动，才能拿到 move 事件做「继续下拉关闭面板」
  const [scrollEnabled, setScrollEnabled] = useState(true)
  const listRef = useRef<FlatList<LX.Music.MusicInfo>>(null)
  const dragY = useRef(new Animated.Value(0)).current
  const scrollYRef = useRef(0)
  const touchRef = useRef({ y: 0, top: 0, mode: '' as '' | 'sheet' | 'list' | 'native' })
  // 从顶部往上拖时原生滚动是关掉的，松手用一次平滑滚动补一点惯性
  const lastMoveRef = useRef({ y: 0, t: 0, v: 0 })
  // 下拉关闭时手指可能还按在某一行的 Pressable 上，松手不要顺带切歌
  const suppressPressRef = useRef(false)
  const playInfo = usePlayInfo()

  const listId = playInfo.playerListId
  const activeIndex = playInfo.playerPlayIndex

  const list = useMemo(() => {
    if (!listId) return []
    return getList(listId) as LX.Music.MusicInfo[]
  // 打开面板时刷新一次列表
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId, visible])

  useImperativeHandle(ref, () => ({
    show() {
      setVisible(true)
    },
  }))

  // 序号列按最大位数预留宽度，三位数以上不会被挤成竖排
  const indexWidth = useMemo(() => getIndexColumnWidth(list.length, 18, 8), [list.length])

  const scrollToActive = useCallback(() => {
    // 与 viewPosition: 0.5 等价：尽量居中，靠近首尾时贴边，不产生空白
    const maxOffset = Math.max(0, list.length * ITEM_HEIGHT - LIST_MAX_HEIGHT)
    const offset = Math.min(maxOffset, Math.max(0, activeIndex * ITEM_HEIGHT - (LIST_MAX_HEIGHT - ITEM_HEIGHT) / 2))
    scrollYRef.current = offset
    listRef.current?.scrollToOffset({ offset, animated: false })
  }, [activeIndex, list.length])

  // 每次打开都把当前播放歌曲滚到列表中间，并复位下拉位移
  useEffect(() => {
    if (!visible) return
    dragY.setValue(0)
    const timer = setTimeout(scrollToActive, 80)
    return () => { clearTimeout(timer) }
  }, [visible, scrollToActive, list.length, dragY])

  const handleTouchStart = useCallback((e: GestureResponderEvent) => {
    suppressPressRef.current = false
    touchRef.current = { y: e.nativeEvent.pageY, top: scrollYRef.current, mode: '' }
    lastMoveRef.current = { y: e.nativeEvent.pageY, t: e.nativeEvent.timestamp, v: 0 }
  }, [])

  // 滚到第一首时关掉原生滚动：这样下拉手势会交给面板（原生 ScrollView 会吃掉纵向手势），
  // 往下拖就关闭、往上拖继续滚列表；离开顶部后再交还原生滚动，保留惯性。
  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y
    scrollYRef.current = y
    setScrollEnabled(y > 0.5)
  }, [])

  const handleTouchMove = useCallback((e: GestureResponderEvent) => {
    const touch = touchRef.current
    const dy = e.nativeEvent.pageY - touch.y
    if (!touch.mode) {
      if (Math.abs(dy) < 4) return
      if (dy > 0) {
        // 第一首没有完全露出时，下拉优先滚动列表，不触发面板收起
        if (touch.top > 0.5 || scrollYRef.current > 0.5) {
          touch.mode = 'native'
          return
        }
        touch.mode = 'sheet'
      } else {
        touch.mode = 'list'
      }
    }
    if (touch.mode === 'native') return
    if (touch.mode === 'sheet') {
      suppressPressRef.current = true
      dragY.setValue(Math.max(0, dy))
    } else {
      const last = lastMoveRef.current
      const dt = e.nativeEvent.timestamp - last.t
      if (dt > 0) last.v = (e.nativeEvent.pageY - last.y) / dt
      last.y = e.nativeEvent.pageY
      last.t = e.nativeEvent.timestamp
      listRef.current?.scrollToOffset({ offset: Math.max(0, touch.top - dy), animated: false })
    }
  }, [dragY])

  const handleTouchEnd = useCallback((e: GestureResponderEvent) => {
    const touch = touchRef.current
    const mode = touch.mode
    touchRef.current = { ...touch, mode: '' }
    // 留在顶部时继续保持原生滚动关闭，下一次下拉才能继续关闭面板
    setScrollEnabled(scrollYRef.current > 0.5)
    if (mode !== 'sheet') {
      // 补一段惯性，避免从顶部往上滑时「松手就停」
      const v = lastMoveRef.current.v
      if (mode === 'list' && v < -0.05) {
        const offset = scrollYRef.current + Math.min(600, -v * 300)
        listRef.current?.scrollToOffset({ offset, animated: true })
      }
      return
    }
    const dy = e.nativeEvent.pageY - touch.y
    if (dy > 80) {
      setVisible(false)
      return
    }
    Animated.spring(dragY, {
      toValue: 0,
      useNativeDriver: false,
      damping: 22,
      stiffness: 260,
      mass: 0.9,
    }).start()
  }, [dragY])

  const handlePress = useCallback((index: number) => {
    if (suppressPressRef.current) return
    if (!listId || index === activeIndex) return
    void playList(listId, index)
  }, [activeIndex, listId])

  const renderItem = useCallback(({ item, index }: { item: LX.Music.MusicInfo, index: number }) => (
    <ListItem item={item} index={index} active={index === activeIndex} indexWidth={indexWidth} onPress={handlePress} />
  ), [activeIndex, handlePress, indexWidth])

  const getItemLayout = useCallback((data: unknown, index: number) => ({
    length: ITEM_HEIGHT,
    offset: ITEM_HEIGHT * index,
    index,
  }), [])

  const keyExtractor = useCallback((item: LX.Music.MusicInfo) => item.id, [])

  return (
    <IOSBottomSheet
      visible={visible}
      onClose={() => { setVisible(false) }}
      dragY={dragY}
      title={t('playing')}
      description={t('play_queue_count', { num: list.length })}
    >
      <View
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
      <FlatList
        ref={listRef}
        style={{ maxHeight: LIST_MAX_HEIGHT, flexGrow: 0, marginBottom: spacing.xs }}
        contentContainerStyle={{
          borderRadius: 12,
          overflow: 'hidden',
          // 浮层已是原生玻璃时列表不再铺不透明底，否则中间会出现一块白
          backgroundColor: isLiquidGlassSupported && hasNativeGlassView
            ? 'transparent'
            : colors.secondaryGroupedBackground,
        }}
        data={list}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        ItemSeparatorComponent={Separator}
        onLayout={() => { if (visible) requestAnimationFrame(scrollToActive) }}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        scrollEnabled={scrollEnabled}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews
        showsVerticalScrollIndicator={false}
      />
      </View>
    </IOSBottomSheet>
  )
})
