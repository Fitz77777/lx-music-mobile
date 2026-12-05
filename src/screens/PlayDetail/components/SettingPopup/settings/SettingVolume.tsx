import { useState } from 'react'
import { View } from 'react-native'

import IOSText from '@/components/ios/Text'
import IOSSlider from '@/components/ios/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { setVolume } from '@/plugins/player'
import { markTimeoutExitInteraction } from '@/core/player/timeoutExit'
import SettingBlock from './SettingBlock'

export default ({ showSeparator }: { showSeparator?: boolean }) => {
  const { colors } = useIOSTheme()
  const volume = Math.trunc(useSettingValue('player.volume') * 100)
  const [sliderSize, setSliderSize] = useState(volume)
  const [isSliding, setSliding] = useState(false)
  const t = useI18n()

  const handleValueChange = (value: number) => {
    value = Math.trunc(value)
    setSliderSize(value)
    markTimeoutExitInteraction()
    void setVolume(value / 100)
  }
  const handleSlidingComplete = (value: number) => {
    setSliding(false)
    value = Math.trunc(value)
    if (volume == value) return
    updateSetting({ 'player.volume': value / 100 })
  }

  return (
    <SettingBlock showSeparator={showSeparator}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IOSText variant="body" style={{ flex: 1 }}>{t('play_detail_setting_volume')}</IOSText>
        <IOSText variant="body" color={colors.secondaryLabel}>{isSliding ? sliderSize : volume}</IOSText>
      </View>
      <IOSSlider
        minimumValue={0}
        maximumValue={100}
        onSlidingComplete={handleSlidingComplete}
        onValueChange={handleValueChange}
        onSlidingStart={() => { setSliding(true) }}
        step={1}
        value={volume}
      />
    </SettingBlock>
  )
}
