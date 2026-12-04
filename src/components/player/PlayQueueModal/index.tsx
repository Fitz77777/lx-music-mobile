import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Animated, FlatList, Pressable, View } from 'react-native'

import Image from '@/components/common/Image'
import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSText from '@/components/ios/Text'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { usePlayInfo } from '@/store/player/hook'
import { playList } from '@/core/player/player'
import { getList } from '@/core/player/playInfo'

const ITEM_HEIGHT = 56
const LIST_MAX_HEIGHT = 322

const ListItem = memo(({ item, index, active, onPress }: {
  item: LX.Music.MusicInfo
  index: number
  active: boolean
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
      <IOSText variant="caption1" color={colors.tertiaryLabel} style={{ width: 15, textAlign: 'center' }}>
        {index + 1}
      </IOSText>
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
      {active
        ? <IOSText variant="caption1" color={accent}>{t('playing')}</IOSText>
        : null}
    </Pressable>
  )
}, (prev, next) => {
  return prev.item === next.item && prev.index === next.index && prev.active === next.active
})

const Separator = () => {
  const { colors, hairline } = useIOSTheme()
  return <View style={{ height: hairline, backgroundColor: colors.rowSeparator }} />
}

export interface PlayQueueModalType {
  show: () => void
}

/** iOS 播放队列：底部面板（原型 #queueSheet），点击歌曲直接切歌 */
export default forwardRef<PlayQueueModalType, {}>((props, ref) => {
  const t = useI18n()
  const { colors, spacing } = useIOSTheme()
  const [visible, setVisible] = useState(false)
  const listRef = useRef<FlatList<LX.Music.MusicInfo>>(null)
  const dragY = useRef(new Animated.Value(0)).current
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

  const scrollToActive = useCallback(() => {
    try {
      // viewPosition 0.5：尽量居中，靠近首尾时由列表自身夹住，不会留出空白
      listRef.current?.scrollToIndex({ index: Math.max(0, activeIndex), viewPosition: 0.5, animated: false })
    } catch {}
  }, [activeIndex])

  // 每次打开都把当前播放歌曲滚到列表中间，并复位下拉位移
  useEffect(() => {
    if (!visible) return
    dragY.setValue(0)
    const timer = setTimeout(scrollToActive, 80)
    return () => { clearTimeout(timer) }
  }, [visible, scrollToActive, list.length, dragY])

  const handlePress = useCallback((index: number) => {
    if (!listId || index === activeIndex) return
    void playList(listId, index)
  }, [activeIndex, listId])

  const renderItem = useCallback(({ item, index }: { item: LX.Music.MusicInfo, index: number }) => (
    <ListItem item={item} index={index} active={index === activeIndex} onPress={handlePress} />
  ), [activeIndex, handlePress])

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
      header={(
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <IOSText variant="title3" weight="700" numberOfLines={1} style={{ letterSpacing: 0.2 }}>{t('playing')}</IOSText>
          <IOSText variant="footnote" color={colors.secondaryLabel} numberOfLines={1}>
            {t('play_queue_count', { num: list.length })}
          </IOSText>
        </View>
      )}
    >
      <FlatList
        ref={listRef}
        style={{ maxHeight: LIST_MAX_HEIGHT, flexGrow: 0, marginBottom: spacing.lg }}
        contentContainerStyle={{
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: colors.secondaryGroupedBackground,
        }}
        data={list}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        ItemSeparatorComponent={Separator}
        onLayout={() => { if (visible) requestAnimationFrame(scrollToActive) }}
        onScrollToIndexFailed={() => {
          listRef.current?.scrollToOffset({ offset: Math.max(0, (activeIndex - 2) * ITEM_HEIGHT), animated: false })
        }}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews
        showsVerticalScrollIndicator={false}
      />
    </IOSBottomSheet>
  )
})
