import { useMemo } from 'react'
import { View } from 'react-native'

import IOSText from '@/components/ios/Text'
import IOSSegmentedControl from '@/components/ios/SegmentedControl'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import SettingBlock from './SettingBlock'

type Align_Type = LX.AppSetting['playDetail.style.align']

const ALIGN_LIST = ['left', 'center', 'right'] as const

export default ({ showSeparator }: { showSeparator?: boolean }) => {
  const t = useI18n()
  const align = useSettingValue('playDetail.style.align')
  const values = useMemo(() => ALIGN_LIST.map(id => t(`play_detail_setting_lrc_align_${id}`)), [t])
  const selectedIndex = Math.max(0, ALIGN_LIST.indexOf(align))

  return (
    <SettingBlock showSeparator={showSeparator}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }}>
        <IOSText variant="body" style={{ flex: 1 }}>{t('play_detail_setting_lrc_align')}</IOSText>
        <IOSSegmentedControl
          values={values}
          selectedIndex={selectedIndex}
          onChange={index => { updateSetting({ 'playDetail.style.align': ALIGN_LIST[index] as Align_Type }) }}
          segmentWidth={58}
          height={32}
        />
      </View>
    </SettingBlock>
  )
}
