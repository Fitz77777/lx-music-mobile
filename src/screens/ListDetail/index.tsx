import { useEffect } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import PageContent from '@/components/PageContent'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import CoverArt from '@/components/ios/CoverArt'
import CoverGlow from '@/components/ios/CoverGlow'
import MusicList from '@/screens/Home/Views/Mylist/MusicList'
import { setActiveList } from '@/core/list'
import { playList } from '@/core/player/player'
import { useMusicList } from '@/store/list/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import { useI18n } from '@/lang'
import { saveListPrevSelectId } from '@/utils/data'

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
  const list = useMusicList()
  const insets = useSafeAreaInsets()

  useEffect(() => {
    saveListPrevSelectId(listId)
    setActiveList(listId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId])

  // 自建歌单没有独立封面时，用第一首歌的封面作为歌单封面/头部取色
  const coverPic = list[0]?.meta.picUrl ?? undefined

  const handlePlayAll = () => {
    if (!list.length) return
    void playList(listId, 0)
  }

  return (
    <PageContent safeArea={false}>
      <View style={{ flex: 1 }}>
        <CoverGlow uri={coverPic} seed={title} height={insets.top + 300} />
        <View style={{ flex: 1 }}>
          <View style={{ paddingTop: insets.top + 6 }}>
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
          <BottomOverlayInsetProvider value={92}>
            <MusicList showActiveList={false} showCover={false} listId={listId} startAtTop />
          </BottomOverlayInsetProvider>
        </View>
      </View>
    </PageContent>
  )
}
