import { memo } from 'react'
import { View } from 'react-native'

import IOSText from '@/components/ios/Text'
import { usePlayerMusicInfo, usePlayMusicInfo } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { getSourceColor } from '@/components/ios/sourceColor'

/** 播放页底部歌曲信息（原型 .pc-top）：标题 + 歌手 + 音源/音质。 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const { colors } = useIOSTheme()
  const source = (playMusicInfo.musicInfo as LX.Music.MusicInfo | null | undefined)?.source ?? ''
  const color = getSourceColor(source)

  return (
    <View style={{ paddingHorizontal: 30, paddingTop: 10 }}>
      <IOSText size={19} weight="700" numberOfLines={1} style={{ letterSpacing: -0.2 }}>{musicInfo.name}</IOSText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
        <IOSText size={13} color={colors.secondaryLabel} numberOfLines={1}>{musicInfo.singer}</IOSText>
        <View style={{
          paddingHorizontal: 5,
          paddingVertical: 1,
          borderRadius: 4,
          backgroundColor: color + '1F',
        }}>
          <IOSText size={9.5} weight="700" color={color} numberOfLines={1}>
            {(source || '').toUpperCase()}
          </IOSText>
        </View>
      </View>
    </View>
  )
})
