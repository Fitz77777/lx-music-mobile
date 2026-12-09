import { Children, memo } from 'react'
import { View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import GlassSurface from '@/components/ios/Glass'
import { useSettingFlat } from './flat'

interface Props {
  /** 保留给各设置页共用（iOS 二级页不显示分组小标题） */
  title?: string
  children: React.ReactNode | React.ReactNode[]
}

/**
 * iOS 分组卡片。子项之间自动插入 hairline 分隔线。
 * 只负责外观，子项仍复用各设置项原有的逻辑组件。
 * 二级页不显示左上角的分组小标题，卡片直接接在页面顶部。
 * 平板上（SettingFlatContext）不铺卡片底色，只保留分隔线。
 */
export default memo(({ children }: Props) => {
  const { colors, spacing, hairline } = useIOSTheme()
  const flat = useSettingFlat()
  const items = Children.toArray(children).filter(Boolean)

  const body = items.map((child, index) => (
    <View key={index}>
      {child}
      {index < items.length - 1
        ? (
            <View style={{
              height: hairline,
              marginLeft: spacing.lg,
              backgroundColor: colors.rowSeparator,
            }} />
          )
        : null}
    </View>
  ))

  if (flat) {
    return (
      <View style={{ marginBottom: spacing.xl }}>
        {body}
      </View>
    )
  }

  return (
    <GlassSurface
      radius={18}
      intensity="regular"
      shadow="chip"
      solid
      style={{ marginBottom: spacing.xl, marginHorizontal: 14 }}
    >
      {body}
    </GlassSurface>
  )
})
