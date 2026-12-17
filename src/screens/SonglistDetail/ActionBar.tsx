import { memo } from 'react'
import { Pressable, View } from 'react-native'

import GlassSurface from '@/components/ios/Glass'
import IOSIcon from '@/components/ios/Icon'
import IOSHeart from '@/components/ios/Heart'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { handleCollect, handlePlay } from './listAction'
import songlistState from '@/store/songlist/state'
import { useListInfo } from './state'
import { useIsCollected } from '@/utils/hooks'

/**
 * iOS 歌单详情操作区（原型 .dactions）：
 * 左侧「播放全部」实心胶囊（强调色 + 光晕），右侧「收藏」玻璃胶囊，
 * 两端分布，上下留白 20 / 6。
 */
export default memo(() => {
  const t = useI18n()
  const info = useListInfo()
  const { colors, accent, withAlpha } = useIOSTheme()
  const collected = useIsCollected([info.id, info.source ? `${info.source}__${info.id}` : undefined])

  const handlePlayAll = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handlePlay(info.id, info.source, songlistState.listDetailInfo.list)
  }

  const handleCollection = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handleCollect(info.id, info.source, songlistState.listDetailInfo.info.name || info.name)
  }

  return (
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
        onPress={handlePlayAll}
        style={({ pressed }) => ({
          height: 40,
          paddingHorizontal: 18,
          borderRadius: 999,
          backgroundColor: accent,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          opacity: pressed ? 0.86 : 1,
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
      <GlassSurface
        radius={999}
        intensity="regular"
        shadow="chip"
        style={{ height: 40 }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={handleCollection}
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
  )
})
