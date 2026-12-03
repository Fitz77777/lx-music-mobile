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

/** iOS 26 标签筛选胶囊：显示当前标签名 + 下拉箭头（原型 .chip.filter） */
export default forwardRef<CurrentTagBtnType, CurrentTagBtnProps>(({ onShowList }, ref) => {
  const t = useI18n()
  const [name, setName] = useState('')
  const { colors, accent } = useIOSTheme()
  const active = !!name && name != t('songlist_tag_default')
  const label = active ? name : t('songlist_tags')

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
        height: 34,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: active ? 'transparent' : colors.glassBorder,
        backgroundColor: active ? accent : colors.glass,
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
