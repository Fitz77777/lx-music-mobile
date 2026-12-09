import { memo } from 'react'
import { type StyleProp, type TextStyle } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import CustomIcon, { hasCustomIcon } from './CustomIcons'

export interface IOSIconProps {
  name: string
  /** iOS 图标尺寸（pt），不走 Android 的缩放 */
  size?: number
  color?: string
  /** 自绘图标（如 queue）的描边粗细，未传时用默认 1.7 */
  strokeWidth?: number
  style?: StyleProp<TextStyle>
}

/** iOS 图标：绕过 scaleSizeW，保持 SF Symbol 级别的固定尺寸 */
export const IOSIcon = memo(({ name, size = 22, color, strokeWidth, style }: IOSIconProps) => {
  const { colors } = useIOSTheme()
  const iconColor = color ?? colors.label
  // 字体里没有合适字形的图标走自绘 SVG（账号 / 云同步 / 网络）
  if (hasCustomIcon(name)) {
    return <CustomIcon name={name} size={size} color={iconColor} strokeWidth={strokeWidth} />
  }
  return <Icon name={name} rawSize={size} color={iconColor} style={style} />
})

export default IOSIcon
