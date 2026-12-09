import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated, Easing, FlatList, Modal, Platform, Pressable, StyleSheet, View,
} from 'react-native'

import Comment from '@/screens/Comment'
import CoverArt from '@/components/ios/CoverArt'
import GlassBlur from '@/components/ios/GlassBlur'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useWindowSize } from '@/utils/hooks'
import { usePlayInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { getList } from '@/core/player/playInfo'
import { playList } from '@/core/player/player'
import { MUSIC_TOGGLE_MODE } from '@/config/constant'
import { getMusicFormat } from '@/screens/PlayDetail/format'
import { getIndexColumnWidth } from '@/utils/tools'

export type PlayPanelTab = 'queue' | 'comments'

interface PlaySidePanelProps {
  visible: boolean
  /** 播放页：队列 / 评论分段；迷你播放器只显示队列 */
  showComments?: boolean
  tab?: PlayPanelTab
  onTabChange?: (tab: PlayPanelTab) => void
  onClose: () => void
  componentId?: string
}

/** 当前播放行的小均衡器（原型 .q-eq） */
const EqBars = ({ color }: { color: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 12 }}>
    {[5, 9, 7, 11].map((height, index) => (
      <View key={index} style={{ width: 2.5, height, borderRadius: 1, backgroundColor: color }} />
    ))}
  </View>
)

const QueueRow = memo(({
  item, index, active, indexWidth, sourceNameType, qualitySetting, withAlpha, onPress,
}: {
  item: LX.Music.MusicInfo
  index: number
  active: boolean
  indexWidth: number
  sourceNameType: string
  qualitySetting: LX.Quality
  withAlpha: (color: string, alpha: number) => string
  onPress: (index: number) => void
}) => {
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const source = item.source
  const color = getSourceColor(source)
  const sourceName = source == 'local'
    ? t('source_local')
    : t(`source_${sourceNameType}_${source}` as 'source_alias_wy')
  const format = getMusicFormat(item, qualitySetting)

  return (
    <Pressable
      onPress={() => { onPress(index) }}
      style={({ pressed }) => ({
        height: 56,
        marginHorizontal: 8,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        gap: 10,
        backgroundColor: active
          ? withAlpha(accent, 0.1)
          : pressed
            ? colors.tertiaryFill
            : 'transparent',
      })}
    >
      <View style={{ width: indexWidth, alignItems: 'center' }}>
        {active
          ? <EqBars color={accent} />
          : <IOSText size={11.5} color={colors.tertiaryLabel} numberOfLines={1}>{index + 1}</IOSText>}
      </View>
      <CoverArt
        url={item.meta?.picUrl ?? undefined}
        seed={item.name}
        size={40}
        radius={11}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <IOSText size={14} weight="600" numberOfLines={1}>{item.name}</IOSText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
          <View style={{
            paddingHorizontal: 4,
            paddingVertical: 1,
            borderRadius: 4,
            backgroundColor: withAlpha(color, 0.12),
          }}>
            <IOSText size={9.5} weight="700" color={color} numberOfLines={1}>{sourceName}</IOSText>
          </View>
          {format
            ? (
                <View style={{
                  paddingHorizontal: 4,
                  paddingVertical: 1,
                  borderRadius: 4,
                  borderWidth: 1,
                  borderColor: colors.tertiaryLabel,
                }}>
                  <IOSText size={9} weight="700" color={colors.tertiaryLabel} numberOfLines={1}>{format}</IOSText>
                </View>
              )
            : null}
          <IOSText size={11.5} color={colors.secondaryLabel} numberOfLines={1} style={{ flexShrink: 1 }}>
            {item.singer}
          </IOSText>
        </View>
      </View>
      {item.interval
        ? <IOSText size={11} color={colors.tertiaryLabel} numberOfLines={1}>{item.interval}</IOSText>
        : null}
    </Pressable>
  )
})
QueueRow.displayName = 'QueueRow'

/**
 * 播放页 / 迷你播放器共用的右侧浮层（原型 .queue-panel）：
 * 播放队列与评论共用一个从右侧滑入的圆角面板，顶部是分段控件；
 * 迷你播放器传入 showComments={false}，只显示队列。
 */
export default memo(({
  visible, showComments = true, tab = 'queue', onTabChange, onClose, componentId = '',
}: PlaySidePanelProps) => {
  const t = useI18n()
  const { colors, accent, shadow, withAlpha } = useIOSTheme()
  const { width: winWidth } = useWindowSize()
  const panelWidth = Math.min(430, Math.max(360, Math.round(winWidth * 0.34)))

  const [mounted, setMounted] = useState(visible)
  const [commentTotal, setCommentTotal] = useState(0)
  const activeTab: PlayPanelTab = showComments ? tab : 'queue'

  const playInfo = usePlayInfo()
  const togglePlayMethod = useSettingValue('player.togglePlayMethod')
  const sourceNameType = useSettingValue('common.sourceNameType')
  const qualitySetting = useSettingValue('player.playQuality')
  const listId = playInfo.playerListId
  const activeIndex = playInfo.playerPlayIndex
  // 打开面板时刷新一次队列
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => listId ? getList(listId) as LX.Music.MusicInfo[] : [], [listId, visible])
  const indexWidth = useMemo(() => getIndexColumnWidth(list.length, 20, 8), [list.length])

  const modeLabel = useMemo(() => {
    switch (togglePlayMethod) {
      case MUSIC_TOGGLE_MODE.listLoop: return t('play_list_loop')
      case MUSIC_TOGGLE_MODE.random: return t('play_list_random')
      case MUSIC_TOGGLE_MODE.list: return t('play_list_order')
      case MUSIC_TOGGLE_MODE.singleLoop: return t('play_single_loop')
      default: return t('play_single')
    }
  }, [t, togglePlayMethod])

  const progress = useRef(new Animated.Value(visible ? 0 : 1)).current
  const backdropOpacity = useRef(new Animated.Value(0)).current
  const closingRef = useRef(false)

  useEffect(() => {
    if (visible) {
      closingRef.current = false
      setMounted(true)
      Animated.parallel([
        Animated.timing(progress, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      ]).start()
    }
  }, [visible, progress, backdropOpacity])

  const requestClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    Animated.parallel([
      Animated.timing(progress, {
        toValue: 1,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) {
        setMounted(false)
        onClose()
      }
    })
  }, [backdropOpacity, onClose, progress])

  const handlePlay = useCallback((index: number) => {
    if (!listId || index == activeIndex) return
    void playList(listId, index)
  }, [activeIndex, listId])

  const renderItem = useCallback(({ item, index }: { item: LX.Music.MusicInfo, index: number }) => (
    <QueueRow
      item={item}
      index={index}
      active={index == activeIndex}
      indexWidth={indexWidth}
      sourceNameType={sourceNameType}
      qualitySetting={qualitySetting}
      withAlpha={withAlpha}
      onPress={handlePlay}
    />
  ), [activeIndex, handlePlay, indexWidth, qualitySetting, sourceNameType, withAlpha])

  const keyExtractor = useCallback((item: LX.Music.MusicInfo) => item.id, [])

  if (!mounted) return null

  const renderTab = (id: PlayPanelTab, label: string, count: number) => {
    const active = activeTab == id
    return (
      <Pressable
        key={id}
        onPress={() => { onTabChange?.(id) }}
        style={{
          flex: 1,
          height: 34,
          borderRadius: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
          backgroundColor: active ? colors.solidCard : 'transparent',
          ...(active ? shadow.chip : null),
        }}
      >
        <IOSText
          size={13}
          weight={active ? '700' : '600'}
          color={active ? colors.label : colors.secondaryLabel}
          numberOfLines={1}
        >{label}</IOSText>
        {count > 0
          ? <IOSText size={10.5} weight="700" color={accent} numberOfLines={1}>{count}</IOSText>
          : null}
      </Pressable>
    )
  }

  return (
    <Modal
      transparent
      visible={mounted}
      onRequestClose={requestClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
          <GlassBlur radius={0} material="chrome" />
          <View style={[StyleSheet.absoluteFill, {
            backgroundColor: colors.overlay,
            // Android 不再有背景模糊，用稍重的遮罩保证侧栏内容的对比度
            opacity: Platform.OS == 'android' ? 0.38 : 0.22,
          }]} />
        </Animated.View>
        <Pressable style={StyleSheet.absoluteFill} onPress={requestClose} accessibilityRole="button" />
        <Animated.View
          style={{
            position: 'absolute',
            top: 16,
            bottom: 16,
            right: 16,
            width: panelWidth,
            borderRadius: 30,
            backgroundColor: colors.secondaryGroupedBackground,
            transform: [{ translateX: Animated.multiply(progress, panelWidth + 16) }],
            ...shadow.raised,
          }}
        >
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 10,
          }}>
            {showComments
              ? (
                  <View style={{
                    flex: 1,
                    flexDirection: 'row',
                    gap: 3,
                    padding: 3,
                    borderRadius: 13,
                    backgroundColor: colors.quaternaryFill,
                  }}>
                    {renderTab('queue', t('play_queue_title'), list.length)}
                    {renderTab('comments', t('comment'), commentTotal)}
                  </View>
                )
              : (
                  <IOSText size={15.5} weight="700" numberOfLines={1} style={{ flex: 1 }}>
                    {t('play_queue_title')}
                  </IOSText>
                )}
            <Pressable
              onPress={requestClose}
              hitSlop={8}
              accessibilityRole="button"
              style={({ pressed }) => ({
                width: 30,
                height: 30,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <IOSIcon name="close" size={20} color={colors.secondaryLabel} />
            </Pressable>
          </View>

          {activeTab == 'queue'
            ? (
                <View style={{ flex: 1 }}>
                  <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
                    <IOSText size={11.5} weight="600" color={colors.secondaryLabel} numberOfLines={1}>
                      {t('play_queue_count', { num: list.length })} · {modeLabel}
                    </IOSText>
                  </View>
                  <FlatList
                    style={{ flex: 1 }}
                    data={list}
                    renderItem={renderItem}
                    keyExtractor={keyExtractor}
                    contentContainerStyle={{ paddingBottom: 12 }}
                    showsVerticalScrollIndicator={false}
                  />
                </View>
              )
            : (
                <Comment
                  embedded
                  componentId={componentId}
                  onTotalChange={setCommentTotal}
                />
              )}
        </Animated.View>
      </View>
    </Modal>
  )
})
