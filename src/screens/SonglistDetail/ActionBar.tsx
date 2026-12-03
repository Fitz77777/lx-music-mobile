import { memo } from 'react'
import { View } from 'react-native'

import IOSButton from '@/components/ios/Button'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { handleCollect, handlePlay } from './listAction'
import songlistState from '@/store/songlist/state'
import { useListInfo } from './state'
import { useIsCollected } from '@/utils/hooks'

/** iOS 歌单详情操作区：收藏 + 播放全部 */
export default memo(() => {
  const t = useI18n()
  const info = useListInfo()
  const { spacing } = useIOSTheme()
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
      height: 36,
      paddingHorizontal: spacing.lg,
      marginBottom: 8,
      gap: spacing.md,
    }}>
      <IOSButton
        size="small"
        title={t('play_all')}
        icon="play"
        variant="filled"
        onPress={handlePlayAll}
        style={{ flex: 1, height: 36 }}
      />
      <IOSButton
        size="small"
        title={collected ? t('car_collected') : t('collect_songlist')}
        icon="love"
        variant="tinted"
        onPress={handleCollection}
        style={{ flex: 1, height: 36 }}
      />
    </View>
  )
})
