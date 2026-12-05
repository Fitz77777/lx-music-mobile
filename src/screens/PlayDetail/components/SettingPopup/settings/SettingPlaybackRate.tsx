import { useState } from 'react'
import { Pressable, View } from 'react-native'

import IOSText from '@/components/ios/Text'
import IOSSlider from '@/components/ios/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { setPlaybackRate, updateMetaData } from '@/plugins/player'
import { setPlaybackRate as setLyricPlaybackRate } from '@/core/lyric'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { markTimeoutExitInteraction } from '@/core/player/timeoutExit'
import SettingBlock from './SettingBlock'

const MIN_VALUE = 60
const MAX_VALUE = 200

export default ({ showSeparator }: { showSeparator?: boolean }) => {
  const { colors, accent } = useIOSTheme()
  const playbackRate = Math.trunc(useSettingValue('player.playbackRate') * 100)
  const [sliderSize, setSliderSize] = useState(playbackRate)
  const [isSliding, setSliding] = useState(false)
  const t = useI18n()

  const handleValueChange = (value: number) => {
    value = Math.trunc(value)
    setSliderSize(value)
    markTimeoutExitInteraction()
    void setPlaybackRate(parseFloat((value / 100).toFixed(2)))
  }
  const handleSlidingComplete = (value: number) => {
    setSliding(false)
    value = Math.trunc(value)
    const rate = value / 100
    void setLyricPlaybackRate(rate)
    void updateMetaData(playerState.musicInfo, playerState.isPlay, playerState.lastLyric, true) // 更新通知栏的播放速率
    if (playbackRate == value) return
    updateSetting({ 'player.playbackRate': rate })
  }
  const handleReset = () => {
    if (settingState.setting['player.playbackRate'] == 1) return
    markTimeoutExitInteraction()
    setSliderSize(100)
    void setPlaybackRate(1).then(() => {
      void updateMetaData(playerState.musicInfo, playerState.isPlay, playerState.lastLyric, true) // 更新通知栏的播放速率
      void setLyricPlaybackRate(1)
    })
    updateSetting({ 'player.playbackRate': 1 })
  }

  return (
    <SettingBlock showSeparator={showSeparator}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IOSText variant="body" style={{ flex: 1 }}>{t('play_detail_setting_playback_rate')}</IOSText>
        <IOSText variant="body" color={colors.secondaryLabel}>{`${((isSliding ? sliderSize : playbackRate) / 100).toFixed(2)}x`}</IOSText>
        <Pressable onPress={handleReset} hitSlop={8} accessibilityRole="button" style={({ pressed }) => ({ marginLeft: 14, opacity: pressed ? 0.5 : 1 })}>
          <IOSText variant="subheadline" weight="500" color={accent}>{t('play_detail_setting_playback_rate_reset')}</IOSText>
        </Pressable>
      </View>
      <IOSSlider
        minimumValue={MIN_VALUE}
        maximumValue={MAX_VALUE}
        onSlidingComplete={handleSlidingComplete}
        onValueChange={handleValueChange}
        onSlidingStart={() => { setSliding(true) }}
        step={1}
        value={playbackRate}
      />
    </SettingBlock>
  )
}
