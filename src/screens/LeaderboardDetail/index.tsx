import { memo, useEffect, useRef, useState } from 'react'
import { Animated, Pressable, View } from 'react-native'

import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import CoverArt from '@/components/ios/CoverArt'
import CoverGlow from '@/components/ios/CoverGlow'
import GlassSurface from '@/components/ios/Glass'
import IOSIcon from '@/components/ios/Icon'
import IOSHeart from '@/components/ios/Heart'
import IOSText from '@/components/ios/Text'
import { getSourceColor } from '@/components/ios/sourceColor'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosPadPlayerOverlayInset } from '@/theme/ios/tokens'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useSettingValue } from '@/store/setting/hook'
import { useIsCollected } from '@/utils/hooks'
import { useI18n } from '@/lang'
import { getBoardDescription } from '@/screens/Home/Views/Leaderboard/boardInfo'
import MusicList, { type MusicListType } from '@/screens/Home/Views/Leaderboard/MusicList'
import { handleCollect, handlePlay } from '@/screens/Home/Views/Leaderboard/listAction'
import boardState from '@/store/leaderboard/state'

export interface LeaderboardDetailProps {
  componentId: string
  boardId: string
  name: string
  source: LX.OnlineSource
  desc?: string
  colorIndex?: number
}

const STICKY_OFFSET = 118

/**
 * 榜单详情：布局与歌单详情（SonglistDetail）对齐。
 * 头部封面与背景取榜单第一首歌的封面，下面是播放全部/收藏和歌曲列表。
 */
export default memo(({ boardId, name, source, desc, colorIndex = 0 }: LeaderboardDetailProps) => {
  const t = useI18n()
  const { colors, accent, withAlpha } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const sourceColor = getSourceColor(source)
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  const sourceName = t(`source_${sourceNameType}_${source}` as 'source_alias_wy')
  const boardDesc = desc ?? getBoardDescription(name, t('leaderboard_default_desc'))
  const collected = useIsCollected([`board__${boardId}`, boardId])

  const musicListRef = useRef<MusicListType>(null)
  const [sticky, setSticky] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [total, setTotal] = useState(0)
  const [coverUrl, setCoverUrl] = useState<string | undefined>()
  const stickyAnim = useRef(new Animated.Value(0)).current
  const stickyVisible = sticky && !selecting
  const playDisabled = loaded && total == 0

  useEffect(() => {
    Animated.timing(stickyAnim, {
      toValue: stickyVisible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start()
  }, [stickyVisible, stickyAnim])

  useEffect(() => {
    setLoaded(false)
    setTotal(0)
    setCoverUrl(undefined)
    musicListRef.current?.loadList(source, boardId)
  }, [source, boardId])

  const handlePlayAll = () => {
    if (playDisabled) return
    const list = boardState.listDetailInfo.id == boardId ? boardState.listDetailInfo.list : undefined
    if (list?.length) void handlePlay(boardId, list, 0)
    else void handlePlay(boardId)
  }

  const playButtonStyle = (pressed: boolean) => ({
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: accent,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    opacity: playDisabled ? 0.4 : pressed ? 0.86 : 1,
    transform: [{ scale: pressed && !playDisabled ? 0.96 : 1 }],
    shadowColor: accent,
    shadowOpacity: playDisabled ? 0 : pressed ? 0.2 : 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: playDisabled ? 0 : 6,
  })

  const header = (
    <View style={{ paddingTop: insets.top + 6 }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 20, alignItems: 'flex-start', gap: 16 }}>
        <CoverArt url={coverUrl} seed={colorIndex} size={120} radius={26} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <IOSText
            size={21}
            weight="700"
            numberOfLines={2}
            style={{ lineHeight: 27, letterSpacing: -0.2, marginBottom: 8 }}
          >{name}</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 }}>
            <View style={{
              borderRadius: 4,
              paddingHorizontal: 4,
              backgroundColor: withAlpha(sourceColor, 0.12),
              flexShrink: 0,
            }}>
              <IOSText
                size={9.5}
                weight="700"
                color={sourceColor}
                numberOfLines={1}
                allowFontScaling={false}
                style={{ lineHeight: 15, letterSpacing: 0.2 }}
              >{sourceName}</IOSText>
            </View>
            <IOSText
              size={13}
              weight="600"
              color={colors.secondaryLabel}
              numberOfLines={1}
              allowFontScaling={false}
              style={{ flex: 1, lineHeight: 17 }}
            >{t('leaderboard_official', { name: sourceName })}</IOSText>
          </View>
          <IOSText
            variant="footnote"
            color={colors.secondaryLabel}
            numberOfLines={2}
            style={{ lineHeight: 20 }}
          >{boardDesc}</IOSText>
          <View style={{ height: 16, marginTop: 4, justifyContent: 'center' }}>
            {loaded
              ? (
                  <IOSText
                    size={12}
                    color={colors.tertiaryLabel}
                    numberOfLines={1}
                    allowFontScaling={false}
                    style={{ lineHeight: 16 }}
                  >{t('list_song_count', { count: total })}</IOSText>
                )
              : null}
          </View>
        </View>
      </View>

      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 6,
      }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('play_all')}
          onPress={handlePlayAll}
          disabled={playDisabled}
          style={({ pressed }) => playButtonStyle(pressed)}
        >
          <IOSIcon name="play" size={14} color="#FFFFFF" />
          <IOSText size={15} weight="600" color="#FFFFFF" numberOfLines={1}>{t('play_all')}</IOSText>
        </Pressable>
        <GlassSurface
          radius={999}
          intensity="regular"
          shadow="chip"
          style={{ height: 40 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('collect')}
            onPress={() => { void handleCollect(boardId, name, source) }}
            style={({ pressed }) => ({
              flex: 1,
              paddingHorizontal: 18,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              overflow: 'hidden',
              backgroundColor: pressed ? withAlpha(colors.label, 0.06) : 'transparent',
            })}
          >
            <IOSHeart size={17} color={collected ? accent : colors.label} filled={collected} />
            <IOSText size={15} weight="600" numberOfLines={1}>
              {t('collect')}
            </IOSText>
          </Pressable>
        </GlassSurface>
      </View>
    </View>
  )

  return (
    <PageContent safeArea={false}>
      <StatusBar />
      <View style={{ flex: 1 }}>
        <CoverGlow uri={coverUrl} seed={colorIndex} height={insets.top + 300} />
        <BottomOverlayInsetProvider value={iosPadPlayerOverlayInset}>
          <MusicList
            ref={musicListRef}
            carded
            ListHeaderComponent={header}
            onLoaded={info => {
              setLoaded(true)
              setTotal(info.total)
              const first = info.list[0]
              const nextCover = first?.meta.picUrl ?? info.list.find(item => item.meta.picUrl)?.meta.picUrl
              if (nextCover) setCoverUrl(nextCover)
            }}
            onMultiSelectModeChange={setSelecting}
            onScroll={y => {
              const next = y > STICKY_OFFSET
              if (next != sticky) setSticky(next)
            }}
          />
        </BottomOverlayInsetProvider>

        <Animated.View
          pointerEvents={stickyVisible ? 'auto' : 'none'}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: insets.top + 6,
            opacity: stickyAnim,
            transform: [
              { translateY: stickyAnim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
              { scale: stickyAnim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
            ],
          }}
        >
          <GlassSurface
            radius={999}
            intensity="regular"
            androidBlur
            shadow="float"
            style={{ height: 50, marginHorizontal: 14 }}
            contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: 6 }}
          >
            <CoverArt url={coverUrl} seed={colorIndex} size={38} radius={12} />
            <IOSText size={15} weight="600" numberOfLines={1} allowFontScaling={false} style={{ flex: 1, marginLeft: 10 }}>
              {name}
            </IOSText>
            <Pressable
              onPress={handlePlayAll}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('play_all')}
              disabled={playDisabled}
              style={({ pressed }) => ({
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: accent,
                opacity: playDisabled ? 0.4 : pressed ? 0.8 : 1,
                transform: [{ scale: pressed && !playDisabled ? 0.94 : 1 }],
              })}
            >
              <IOSIcon name="play" size={16} color="#FFFFFF" />
            </Pressable>
          </GlassSurface>
        </Animated.View>
      </View>
    </PageContent>
  )
})
