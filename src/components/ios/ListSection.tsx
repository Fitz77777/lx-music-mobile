import { Children, cloneElement, isValidElement, memo, type ReactElement, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from './Text'
import GlassSurface from './Glass'

export interface ListSectionProps {
  /** 分组标题，自动大写（中文不受影响） */
  title?: string
  footer?: string
  children: ReactNode
  style?: StyleProp<ViewStyle>
  /** 页面第一个分组：标题不再额外留出分组间距 */
  first?: boolean
}

/**
 * iOS 内嵌分组列表（inset grouped）。
 * 自动给最后一个 ListRow 打上 isLast，避免末尾出现多余分隔线。
 */
export default memo(({ title, footer, children, style, first = false }: ListSectionProps) => {
  const { colors, spacing } = useIOSTheme()
  const items = Children.toArray(children).filter(Boolean)

  return (
    <View style={style}>
      {title
        ? (
            <IOSText
              variant="footnote"
              color={colors.secondaryLabel}
              style={{
                marginTop: first ? 0 : spacing.xl,
                marginBottom: spacing.sm,
                marginHorizontal: 26,
                fontSize: 13,
                textTransform: 'uppercase',
              }}
            >{title}</IOSText>
          )
        : null}
      <GlassSurface
        radius={18}
        intensity="regular"
        shadow="none"
        glass
        androidBlur
        style={{ marginHorizontal: 14 }}
      >
        {
          items.map((child, index) => (
            isValidElement(child)
              ? cloneElement(child as ReactElement<{ isLast?: boolean }>, { isLast: index == items.length - 1 })
              : child
          ))
        }
      </GlassSurface>
      {footer
        ? (
            <IOSText
              variant="footnote"
              color={colors.secondaryLabel}
              style={{
                marginTop: spacing.sm,
                marginBottom: spacing.xl,
                marginHorizontal: spacing.lg + spacing.lg,
              }}
            >{footer}</IOSText>
          )
        : null}
    </View>
  )
})
