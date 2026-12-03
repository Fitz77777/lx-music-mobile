import { memo } from 'react'
import { View } from 'react-native'

import Progress from '@/components/player/ProgressBar'
import IOSText from '@/components/ios/Text'
import { useProgress } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useBufferProgress } from '@/plugins/player'

const PlayTimeCurrent = ({ timeStr }: { timeStr: string }) => {
  const { colors } = useIOSTheme()
  return (
    <IOSText size={11.5} color={colors.tertiaryLabel} numberOfLines={1} allowFontScaling={false}>{timeStr}</IOSText>
  )
}

const PlayTimeMax = memo(({ timeStr }: { timeStr: string }) => {
  const { colors } = useIOSTheme()
  return (
    <IOSText size={11.5} color={colors.tertiaryLabel} numberOfLines={1} allowFontScaling={false}>{timeStr}</IOSText>
  )
})

/** iOS 播放进度（原型 .progress / .times）：左右 24pt，时间只保留当前/总时长。 */
export default () => {
  const { maxPlayTimeStr, nowPlayTimeStr, progress, maxPlayTime } = useProgress()
  const buffered = useBufferProgress()

  return (
    <View style={{ paddingHorizontal: 24 }}>
      <Progress progress={progress} duration={maxPlayTime} buffered={buffered} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <PlayTimeCurrent timeStr={nowPlayTimeStr} />
        <PlayTimeMax timeStr={maxPlayTimeStr} />
      </View>
    </View>
  )
}
