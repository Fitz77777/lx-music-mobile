import { View } from 'react-native'

import IOSSwitch from '@/components/ios/Switch'
import IOSText from '@/components/ios/Text'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import SettingBlock from './SettingBlock'

export default ({ showSeparator }: { showSeparator?: boolean }) => {
  const t = useI18n()
  const isShowLyricProgressSetting = useSettingValue('playDetail.isShowLyricProgressSetting')

  return (
    <SettingBlock showSeparator={showSeparator}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }}>
        <IOSText variant="body" style={{ flex: 1, marginRight: 12 }}>
          {t('play_detail_setting_show_lyric_progress_setting')}
        </IOSText>
        <IOSSwitch
          value={isShowLyricProgressSetting}
          onValueChange={value => { updateSetting({ 'playDetail.isShowLyricProgressSetting': value }) }}
        />
      </View>
    </SettingBlock>
  )
}
