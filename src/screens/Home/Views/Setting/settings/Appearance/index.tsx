import { memo, useMemo } from 'react'

import Section from '../../components/Section'
import SelectRow, { type SelectRowOption } from '../../components/SelectRow'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { setThemeAccent, setThemeMode, type ThemeMode } from '@/core/theme'
import { IOS_ACCENTS } from '@/theme/accents'

/**
 * 外观设置：只有「明暗模式 + 强调色」两个维度。
 *
 * 旧的 LX 主题体系（主题色板、自定义主题、背景图、字体阴影）已移除，
 * 强调色固定为 iOS 系统色 8 色，明暗支持跟随系统 / 浅色 / 深色。
 */
export default memo(() => {
  const t = useI18n()
  const mode = useSettingValue('theme.mode')
  const accent = useSettingValue('theme.accent')

  const modeOptions = useMemo<SelectRowOption[]>(() => [
    { value: 'system', label: t('appearance_system') },
    { value: 'light', label: t('appearance_light') },
    { value: 'dark', label: t('appearance_dark') },
  ], [t])

  const accentOptions = useMemo<SelectRowOption[]>(() => IOS_ACCENTS.map(item => ({
    value: item.id,
    label: t(item.nameKey),
    color: item.color,
  })), [t])

  return (
    <Section title={t('setting_appearance')}>
      <SelectRow
        label={t('appearance_mode')}
        value={mode}
        options={modeOptions}
        onSelect={value => { setThemeMode(value as ThemeMode) }}
      />
      <SelectRow
        label={t('setting_accent')}
        value={accent}
        options={accentOptions}
        onSelect={setThemeAccent}
      />
    </Section>
  )
})
