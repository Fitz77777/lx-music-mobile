import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import PageContent from '@/components/PageContent'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import CoverArt from '@/components/ios/CoverArt'
import CoverGlow from '@/components/ios/CoverGlow'
import GlassSurface from '@/components/ios/Glass'
import MusicList from '@/screens/Home/Views/Mylist/MusicList'
import { setActiveList } from '@/core/list'
import { playList } from '@/core/player/player'
import { useListMusics, useMyList } from '@/store/list/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosPadPlayerOverlayInset } from '@/theme/ios/tokens'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import { useI18n } from '@/lang'
import { saveListPrevSelectId } from '@/utils/data'
import { readPic } from '@/utils/localMediaMetadata'

export interface ListDetailProps {
  componentId: string
  listId: string
  title: string
}

/** 原型 .dhead .cover：120pt 方形、圆角 26 */
const COVER_SIZE = 120

/**
 * 本地歌单详情（我的 → 自建歌单 / 试听列表 / 我的收藏）。
 * 与在线歌单详情同一套版式：封面 120 + 标题 21 + 共 N 首 + 播放全部，
 * 歌曲列表平铺（不再套卡片底色）。
 */
export default ({ componentId, listId, title }: ListDetailProps) => {
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  // 按 listId 直接加载：页面的 activeList 是 effect 里才设置的，
  // 用 activeList 的 hook 会先拿到上一个列表（封面/歌曲数都不对）
  const list = useListMusics(listId)
  const insets = useSafeAreaInsets()
  // 列表头上的封面/标题滚出去后，顶部显示一条同样的悬停胶囊（和歌单广场一致）
  const [sticky, setSticky] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)
  const stickyAnim = useRef(new Animated.Value(0)).current
  const stickyVisible = sticky && !selecting
  // 头部几乎滚完（露出播放按钮那一行）时再出现，避免和头部里的标题重复
  const stickyOffset = headerHeight > 0 ? Math.max(90, headerHeight - 130) : 200

  useEffect(() => {
    Animated.timing(stickyAnim, {
      toValue: stickyVisible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start()
  }, [stickyVisible, stickyAnim])

  useEffect(() => {
    saveListPrevSelectId(listId)
    setActiveList(listId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId])

  // 收藏/导入歌单时保存过封面（部分音源的歌曲本身没有封面）；
  // 没有的话再退回第一张有图的歌曲封面
  const listInfo = useMyList().find(item => item.id == listId)
  const savedCover = listInfo && 'picUrl' in listInfo ? (listInfo.picUrl ?? undefined) : undefined
  const songCover = list.find(item => item.meta.picUrl)?.meta.picUrl
  // 本地歌曲没有 picUrl，封面藏在音频文件里，读一次内嵌图片兜底
  const localMusic = list.find(item => item.source == 'local')
  const localFilePath = localMusic?.meta.filePath
  const [fileCover, setFileCover] = useState<string>()

  useEffect(() => {
    if (savedCover != null || songCover != null || localFilePath == null) {
      setFileCover(undefined)
      return
    }
    let cancelled = false
    void readPic(localFilePath).then(pic => {
      if (cancelled || !pic) return
      setFileCover(pic.startsWith('/') ? `file://${pic}` : pic)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [savedCover, songCover, localFilePath])

  const coverPic = savedCover ?? songCover ?? fileCover

  const handlePlayAll = () => {
    if (!list.length) return
    void playList(listId, 0)
  }

  /**
   * 头部（封面 / 标题 / 播放全部）作为列表头跟着列表一起滚动，
   * 和歌单广场详情保持一致：列表容器占满整页，多选工具条才能钉在页面顶部
   * 浮在头部之上，而不是压在歌曲行上。
   */
  const header = (
    <View
      onLayout={e => {
        const height = e.nativeEvent.layout.height
        setHeaderHeight(prev => Math.abs(prev - height) > 0.5 ? height : prev)
      }}
      style={{ paddingTop: insets.top + 6 }}
    >
      <View style={{ flexDirection: 'row', paddingHorizontal: 20, alignItems: 'center', gap: 16 }}>
        <CoverArt url={coverPic} seed={title} size={COVER_SIZE} radius={26}>
          {coverPic
            ? null
            : (
                <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                  <Svg width={38} height={38} viewBox="0 0 24 24" fill="none">
                    <Path d="M9 18V5l12-2v13" stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                    <Path d="M9 18a3 3 0 1 1-3-3M21 16a3 3 0 1 1-3-3" stroke={accent} strokeWidth={1.8} strokeLinecap="round" />
                  </Svg>
                </View>
              )}
        </CoverArt>
        <View style={{ flex: 1, minWidth: 0 }}>
          <IOSText
            size={21}
            weight="700"
            numberOfLines={2}
            style={{ lineHeight: 27, letterSpacing: -0.2 }}
          >{title}</IOSText>
          <IOSText
            size={12}
            color={colors.tertiaryLabel}
            numberOfLines={1}
            allowFontScaling={false}
            style={{ marginTop: 6, lineHeight: 16 }}
          >{t('list_song_count', { count: list.length })}</IOSText>
        </View>
      </View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 6,
      }}>
        <Pressable
          accessibilityRole="button"
          onPress={handlePlayAll}
          disabled={!list.length}
          style={({ pressed }) => ({
            height: 40,
            paddingHorizontal: 18,
            borderRadius: 999,
            backgroundColor: accent,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            opacity: !list.length ? 0.4 : pressed ? 0.86 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
            shadowColor: accent,
            shadowOpacity: pressed ? 0.2 : 0.3,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 8 },
            elevation: pressed ? 0 : 6,
          })}
        >
          <IOSIcon name="play" size={14} color="#FFFFFF" />
          <IOSText size={15} weight="600" color="#FFFFFF" numberOfLines={1}>{t('play_all')}</IOSText>
        </Pressable>
      </View>
    </View>
  )

  return (
    <PageContent safeArea={false}>
      <View style={{ flex: 1 }}>
        <CoverGlow uri={coverPic} seed={title} height={insets.top + 300} />
        <BottomOverlayInsetProvider value={iosPadPlayerOverlayInset}>
          <MusicList
            showActiveList={false}
            showCover={false}
            listId={listId}
            startAtTop
            header={header}
            onScroll={y => {
              const next = y > stickyOffset
              if (next !== sticky) setSticky(next)
            }}
            onMultiSelectModeChange={setSelecting}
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
            <CoverArt url={coverPic} seed={title} size={38} radius={12}>
              {coverPic
                ? null
                : (
                    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                        <Path d="M9 18V5l12-2v13" stroke={accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                        <Path d="M9 18a3 3 0 1 1-3-3M21 16a3 3 0 1 1-3-3" stroke={accent} strokeWidth={2} strokeLinecap="round" />
                      </Svg>
                    </View>
                  )}
            </CoverArt>
            <IOSText size={15} weight="600" numberOfLines={1} allowFontScaling={false} style={{ flex: 1, marginLeft: 10 }}>
              {title}
            </IOSText>
            <Pressable
              onPress={handlePlayAll}
              hitSlop={6}
              accessibilityRole="button"
              disabled={!list.length}
              style={({ pressed }) => ({
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: accent,
                opacity: !list.length ? 0.4 : pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              })}
            >
              <IOSIcon name="play" size={16} color="#FFFFFF" />
            </Pressable>
          </GlassSurface>
        </Animated.View>
      </View>
    </PageContent>
  )
}
