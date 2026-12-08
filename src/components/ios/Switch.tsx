import { memo } from 'react'
import { Switch } from 'react-native'

export interface IOSSwitchProps {
  value: boolean
  onValueChange?: (value: boolean) => void
  disabled?: boolean
}

/**
 * iOS 开关：使用系统 UISwitch。
 *
 * 完全不设置颜色（trackColor / ios_backgroundColor）—— 之前那个"灰色椭圆"
 * 就是 ios_backgroundColor 在控件背后多画的一层底色。现在外观与按压缩放
 * 全部交给 iOS 26 的系统控件。
 */
export default memo(({ value, onValueChange, disabled }: IOSSwitchProps) => {
  return (
    <Switch
      accessibilityRole="switch"
      value={value}
      disabled={disabled}
      onValueChange={onValueChange}
      style={{ opacity: disabled ? 0.45 : 1 }}
    />
  )
})
