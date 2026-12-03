import { useEffect, useMemo } from 'react'
import { Navigation } from 'react-native-navigation'
import { Pressable, View } from 'react-native'

import PageContent from '@/components/PageContent'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import CoverArt from '@/components/ios/CoverArt'
import PlayerBar from '@/components/player/PlayerBar'
import MusicList from '@/screens/Home/Views/Mylist/MusicList'
import { setActiveList } from '@/core/list'
import { playList } from '@/core/player/player'
import { useIOSPanBack } from '@/navigation/iosGestures'
import { useMusicList } from '@/store/list/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import { useI18n } from '@/lang'

export interface ListDetailProps {
  componentId: string
  listId: string
  title: string
}

/**
 * 本地歌单详情（我的 → 自建歌单 / 试听列表 / 我的收藏）。
 * 复用「我的音乐」页的列表逻辑，只隐藏顶部的歌单 chips，
 * 换成原型的封面 + 名称 + 数量 + 播放全部。
 */
export default ({ componentId, listId, title }: ListDetailProps) => {
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const panBack = useIOSPanBack(componentId)
  const list = useMusicList()
  const insets = useSafeAreaInsets()

  useEffect(() => {
    setActiveList(listId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId])

  const cover = useMemo(() => ({ seed: title }), [title])

  const handleBack = () => {
    void Navigation.pop(componentId)
  }

  const handlePlayAll = () => {
    if (!list.length) return
    void playList(listId, 0)
  }

  return (
    <PageContent safeArea={false}>
      <View style={{ flex: 1 }} {...panBack.panHandlers}>
        <View style={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 6,
          paddingBottom: 12,
          marginBottom: 10,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={handleBack}
              hitSlop={8}
              accessibilityRole="button"
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? colors.press : colors.glassThin,
                borderWidth: 1,
                borderColor: colors.glassBorder,
              })}
            >
              <IOSIcon name="chevron-left" size={20} color={colors.label} />
            </Pressable>
            <IOSText size={17} weight="600" numberOfLines={1} style={{ flex: 1 }}>{title}</IOSText>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 14 }}>
            <CoverArt seed={cover.seed} size={72} radius={18} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <IOSText size={18} weight="700" numberOfLines={2} style={{ lineHeight: 23 }}>{title}</IOSText>
              <IOSText size={11} color={colors.secondaryLabel} numberOfLines={1} allowFontScaling={false} style={{ marginTop: 4, lineHeight: 14 }}>
                {t('list_song_count', { count: list.length })}
              </IOSText>
              <Pressable
                onPress={handlePlayAll}
                disabled={!list.length}
                style={({ pressed }) => ({
                  marginTop: 8,
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  height: 36,
                  paddingHorizontal: 16,
                  borderRadius: 999,
                  backgroundColor: accent,
                  opacity: !list.length ? 0.4 : pressed ? 0.82 : 1,
                })}
              >
                <IOSIcon name="play" size={13} color="#FFFFFF" />
                <IOSText size={13} weight="600" color="#FFFFFF">{t('play_all')}</IOSText>
              </Pressable>
            </View>
          </View>
        </View>
        <BottomOverlayInsetProvider value={insets.bottom + 68}>
          <MusicList showActiveList={false} />
        </BottomOverlayInsetProvider>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom }}>
          <PlayerBar />
        </View>
      </View>
    </PageContent>
  )
}
