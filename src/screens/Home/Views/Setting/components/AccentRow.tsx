import { memo, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import IOSBottomSheet from '@/components/ios/BottomSheet'
import ColorPicker from '@/components/ios/ColorPicker'
import IOSButton from '@/components/ios/Button'
import IOSText from '@/components/ios/Text'
import { useSettingValue } from '@/store/setting/hook'
import { setThemeAccent } from '@/core/theme'
import { IOS_ACCENTS, isCustomAccent } from '@/theme/accents'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'

export interface AccentRowProps {
  /** 由 ListSection 自动注入 */
  isLast?: boolean
}

/** 一级设置「强调色」行：显示当前颜色，点击打开取色盘 + 常见色。 */
export default memo(({ isLast = false }: AccentRowProps) => {
  const t = useI18n()
  const { colors, accent, spacing, hairline } = useIOSTheme()
  const accentId = useSettingValue('theme.accent')
  const [visible, setVisible] = useState(false)

  const label = useMemo(() => {
    if (isCustomAccent(accentId)) return accentId.toUpperCase()
    return t(IOS_ACCENTS.find(item => item.id == accentId)?.nameKey ?? 'theme_accent_red')
  }, [accentId, t])

  return (
    <>
      <Pressable
        onPress={() => { setVisible(true) }}
        accessibilityRole="button"
        style={({ pressed }) => ({
          minHeight: 52,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md - 1,
          flexDirection: 'row',
          alignItems: 'center',
          opacity: pressed ? 0.6 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        })}
      >
        <IOSText variant="callout" numberOfLines={1} style={{ flex: 1, marginRight: spacing.sm }}>{t('setting_accent')}</IOSText>
        <View style={{
          width: 13,
          height: 13,
          borderRadius: 7,
          marginRight: 7,
          backgroundColor: accent,
          borderWidth: 1,
          borderColor: colors.rowSeparator,
        }} />
        <IOSText variant="callout" color={accent} numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </IOSText>
        <Svg width={13} height={17} viewBox="0 0 13 17" fill="none" style={{ marginLeft: 5 }}>
          <Path d="M2.5 6.5 6.5 2.5l4 4" stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M2.5 10.5l4 4 4-4" stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        {!isLast
          ? (
              <View style={{
                position: 'absolute',
                left: spacing.lg,
                right: 0,
                bottom: 0,
                height: hairline,
                backgroundColor: colors.rowSeparator,
              }} />
            )
          : null}
      </Pressable>
      <IOSBottomSheet
        visible={visible}
        onClose={() => { setVisible(false) }}
        title={t('setting_accent')}
      >
        <ColorPicker value={accent} onChange={setThemeAccent} />
        <IOSButton
          variant="filled"
          title={t('done')}
          onPress={() => { setVisible(false) }}
          style={{ marginTop: 18, alignSelf: 'stretch' }}
        />
      </IOSBottomSheet>
    </>
  )
})
