import { useState } from 'react'
import { View } from 'react-native'

import IOSText from '@/components/ios/Text'
import IOSSlider from '@/components/ios/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import SettingBlock from './SettingBlock'

export default ({ direction, showSeparator }: {
  direction: 'horizontal' | 'vertical'
  showSeparator?: boolean
}) => {
  const { colors } = useIOSTheme()
  const settingKey = direction == 'horizontal' ? 'playDetail.horizontal.style.lrcFontSize' : 'playDetail.vertical.style.lrcFontSize'
  const lrcFontSize = useSettingValue(settingKey)
  const [sliderSize, setSliderSize] = useState(lrcFontSize)
  const [isSliding, setSliding] = useState(false)
  const t = useI18n()

  const handleValueChange = (value: number) => {
    setSliderSize(value)
  }
  const handleSlidingComplete = (value: number) => {
    setSliding(false)
    if (lrcFontSize == value) return
    updateSetting({ [settingKey]: value })
  }

  return (
    <SettingBlock showSeparator={showSeparator}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IOSText variant="body" style={{ flex: 1 }}>{t('play_detail_setting_lrc_font_size')}</IOSText>
        <IOSText variant="body" color={colors.secondaryLabel}>{isSliding ? sliderSize : lrcFontSize}</IOSText>
      </View>
      <IOSSlider
        minimumValue={100}
        maximumValue={300}
        onSlidingComplete={handleSlidingComplete}
        onValueChange={handleValueChange}
        onSlidingStart={() => { setSliding(true) }}
        step={2}
        value={lrcFontSize}
      />
    </SettingBlock>
  )
}
