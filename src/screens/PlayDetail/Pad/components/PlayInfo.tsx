import { memo } from 'react'
import { View } from 'react-native'

import Progress from '@/components/ios/ProgressBar'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useProgress } from '@/store/player/hook'
import { useBufferProgress } from '@/plugins/player'

const PlayTimeCurrent = ({ timeStr }: { timeStr: string }) => {
  const { colors } = useIOSTheme()
  return (
    <IOSText size={10.5} weight="600" color={colors.tertiaryLabel} numberOfLines={1} allowFontScaling={false}>
      {timeStr}
    </IOSText>
  )
}

const PlayTimeMax = memo(({ timeStr }: { timeStr: string }) => {
  const { colors } = useIOSTheme()
  return (
    <IOSText size={10.5} weight="600" color={colors.tertiaryLabel} numberOfLines={1} allowFontScaling={false}>
      {timeStr}
    </IOSText>
  )
})

/** 播放进度（原型 .pv-seek / .pv-times）：宽度上限 430，时间只保留当前/总时长 */
export default () => {
  const { maxPlayTimeStr, nowPlayTimeStr, progress, maxPlayTime } = useProgress()
  const buffered = useBufferProgress()

  return (
    <View style={{ width: '100%', maxWidth: 430, alignSelf: 'center', marginTop: 18 }}>
      <Progress progress={progress} duration={maxPlayTime} buffered={buffered} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <PlayTimeCurrent timeStr={nowPlayTimeStr} />
        <PlayTimeMax timeStr={maxPlayTimeStr} />
      </View>
    </View>
  )
}
