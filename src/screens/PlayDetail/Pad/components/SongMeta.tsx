import { memo } from 'react'
import { View } from 'react-native'

import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { usePlayerMusicInfo } from '@/store/player/hook'
import usePlayingMeta from './meta'

/** 原型 .pv-meta：封面下方的歌曲名、歌手与来源/音质标签 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const { colors, withAlpha } = useIOSTheme()
  const { sourceName, format, color } = usePlayingMeta()

  return (
    <View style={{ alignItems: 'center', marginTop: 16, paddingHorizontal: 12, maxWidth: '100%' }}>
      <IOSText
        size={24}
        weight="700"
        numberOfLines={1}
        style={{ letterSpacing: -0.7, textAlign: 'center', maxWidth: '100%' }}
      >{musicInfo.name}</IOSText>
      <IOSText
        size={12.5}
        color={colors.secondaryLabel}
        numberOfLines={1}
        style={{ marginTop: 5, textAlign: 'center', maxWidth: '100%' }}
      >{musicInfo.singer}</IOSText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
        {sourceName
          ? (
              <View style={{
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 5,
                backgroundColor: withAlpha(color, 0.12),
              }}>
                <IOSText size={10} weight="700" color={color} numberOfLines={1}>{sourceName}</IOSText>
              </View>
            )
          : null}
        {format
          ? (
              <View style={{
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 5,
                borderWidth: 1,
                borderColor: colors.tertiaryLabel,
              }}>
                <IOSText size={10} weight="700" color={colors.tertiaryLabel} numberOfLines={1}>{format}</IOSText>
              </View>
            )
          : null}
      </View>
    </View>
  )
})
