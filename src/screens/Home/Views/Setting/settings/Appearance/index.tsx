import { memo, useMemo } from 'react'
import { View } from 'react-native'

import Section from '../../components/Section'
import SelectRow, { type SelectRowOption } from '../../components/SelectRow'
import AccentRow from '../../components/AccentRow'
import { useSettingValue } from '@/store/setting/hook'
import { setThemeMode, type ThemeMode } from '@/core/theme'
import { useI18n } from '@/lang'

/** 外观设置：外观模式 + 主题强调色（平板设置侧栏与二级设置页共用） */
export default memo(() => {
  const t = useI18n()
  const themeMode = useSettingValue('theme.mode')
  const modeOptions = useMemo<SelectRowOption[]>(() => [
    { value: 'system', label: t('appearance_system') },
    { value: 'light', label: t('appearance_light') },
    { value: 'dark', label: t('appearance_dark') },
  ], [t])

  return (
    <Section title={t('setting_appearance')}>
      <View>
        <SelectRow
          label={t('appearance_mode')}
          value={themeMode}
          options={modeOptions}
          onSelect={value => { setThemeMode(value as ThemeMode) }}
        />
        <AccentRow isLast />
      </View>
    </Section>
  )
})
