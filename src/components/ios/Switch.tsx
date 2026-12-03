import { memo } from 'react'
import { Platform, Switch as RNSwitch } from 'react-native'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export interface IOSSwitchProps {
  value: boolean
  onValueChange?: (value: boolean) => void
  disabled?: boolean
}

/** 原生 UISwitch，选中色跟随主题强调色 */
export default memo(({ value, onValueChange, disabled }: IOSSwitchProps) => {
  const { colors, accent } = useIOSTheme()

  return (
    <RNSwitch
      value={value}
      disabled={disabled}
      onValueChange={onValueChange}
      trackColor={{ false: colors.switchTrackOff, true: accent }}
      // iOS 的开关滑块固定是白色；Android 默认会把滑块染成强调色，这里统一成白色
      thumbColor={Platform.OS == 'android' ? '#FFFFFF' : undefined}
      ios_backgroundColor={colors.switchTrackOff}
    />
  )
})
