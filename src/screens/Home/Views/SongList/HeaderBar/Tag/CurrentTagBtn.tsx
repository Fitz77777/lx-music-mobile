import { forwardRef, useImperativeHandle, useState } from 'react'
import { Pressable } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export interface CurrentTagBtnProps {
  onShowList: () => void
}

export interface CurrentTagBtnType {
  setCurrentTagInfo: (name: string) => void
}

const TAG_CHIP_HEIGHT = 34

/**
 * iOS 26 标签筛选按钮：显示当前标签名 + 下拉箭头（原型 .chip.filter）。
 * 未选中时用和排序分段控件同一块灰色填充、同一档圆角，两个控件在同一行才协调。
 */
export default forwardRef<CurrentTagBtnType, CurrentTagBtnProps>(({ onShowList }, ref) => {
  const t = useI18n()
  const [name, setName] = useState('')
  const { colors, accent } = useIOSTheme()
  const active = !!name && name != t('songlist_tag_default')
  // 直接显示当前类别；未选具体类别时显示「默认」，不再显示「歌单类别」占位
  const label = name || t('songlist_tag_default')

  useImperativeHandle(ref, () => ({
    setCurrentTagInfo(name) {
      setName(name)
    },
  }))

  return (
    <Pressable
      onPress={onShowList}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t('songlist_tags')}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: TAG_CHIP_HEIGHT,
        paddingHorizontal: 12,
        borderRadius: Math.round(TAG_CHIP_HEIGHT * 0.28),
        backgroundColor: active ? accent : colors.fill,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <IOSText size={13.5} weight="600" color={active ? colors.onAccent : colors.label} numberOfLines={1} style={{ maxWidth: 90 }}>
        {label}
      </IOSText>
      <IOSIcon name="chevron-right" size={11} color={active ? colors.onAccent : colors.secondaryLabel} style={{ transform: [{ rotate: '90deg' }] }} />
    </Pressable>
  )
})
