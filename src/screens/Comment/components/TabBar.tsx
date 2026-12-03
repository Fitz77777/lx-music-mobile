import { memo } from 'react'
import { Pressable, View } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export type CommentTabId = 'hot' | 'new'

export interface TabBarProps {
  tabs: ReadonlyArray<{ id: CommentTabId, label: string }>
  activeId: CommentTabId
  onTabChange: (id: CommentTabId) => void
  onRefresh: () => void
}

/** iOS 评论页标签（原型 .cm-tabs）：纯文字 + 强调色短下划线 */
export default memo(({ tabs, activeId, onTabChange, onRefresh }: TabBarProps) => {
  const { colors, accent } = useIOSTheme()

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 22,
      paddingTop: 14,
      paddingBottom: 6,
    }}>
      {tabs.map(tab => {
        const active = tab.id == activeId
        return (
          <Pressable
            key={tab.id}
            onPress={() => { onTabChange(tab.id) }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => ({
              marginRight: 20,
              paddingVertical: 2,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <IOSText
              size={15}
              weight={active ? '700' : '400'}
              color={active ? colors.label : colors.secondaryLabel}
            >{tab.label}</IOSText>
            <View style={{
              position: 'absolute',
              left: '50%',
              bottom: -3,
              width: 18,
              height: 3,
              marginLeft: -9,
              borderRadius: 2,
              backgroundColor: accent,
              opacity: active ? 1 : 0,
            }} />
          </Pressable>
        )
      })}
      <Pressable
        onPress={onRefresh}
        hitSlop={8}
        accessibilityRole="button"
        style={({ pressed }) => ({
          marginLeft: 'auto',
          width: 32,
          height: 32,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.5 : 1,
        })}
      >
        <IOSIcon name="available_updates" size={18} color={colors.tertiaryLabel} />
      </Pressable>
    </View>
  )
})
