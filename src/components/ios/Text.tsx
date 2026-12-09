import { memo } from 'react'
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { iosColorsDark, iosColorsLight, iosTypography } from '@/theme/ios/tokens'
import { type IOSTextStyleName } from '@/theme/ios/tokens'

export interface IOSTextProps extends RNTextProps {
  /** 对应 Apple 文本样式，默认 body */
  variant?: IOSTextStyleName
  color?: string
  weight?: TextStyle['fontWeight']
  /** 覆盖样式里的字号（pt） */
  size?: number
  align?: TextStyle['textAlign']
}

export default memo(({ variant = 'body', color, weight, size, align, style, children, ...props }: IOSTextProps) => {
  // 文本只依赖明暗模式，不依赖强调色：避免每个 IOSText 都订阅 theme.accent。
  // typography / 基础色与 useIOSTheme 的返回值一致，渲染结果不变。
  const theme = useTheme()
  const base = iosTypography[variant]
  const defaultColor = theme.isDark ? iosColorsDark.label : iosColorsLight.label

  return (
    <RNText
      allowFontScaling
      style={[
        {
          fontSize: size ?? base.fontSize,
          lineHeight: size == null ? base.lineHeight : Math.round(size * 1.3),
          fontWeight: weight ?? base.fontWeight,
          letterSpacing: base.letterSpacing,
          color: color ?? defaultColor,
        },
        align ? { textAlign: align } : null,
        style,
      ]}
      {...props}
    >{children}</RNText>
  )
})
