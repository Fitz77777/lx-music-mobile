import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView } from 'react-native'
import songlistState, { type SortInfo, type Source } from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from '@/components/ios/Text'

export interface SortTabProps {
  onSortChange: (id: string) => void
}

export interface SortTabType {
  setSource: (source: Source, activeTab: SortInfo['id']) => void
}

/** iOS 歌单排序：胶囊 chips（选中强调色实底，未选中浅灰底） */
export default forwardRef<SortTabType, SortTabProps>(({ onSortChange }, ref) => {
  const [sortList, setSortList] = useState<SortInfo[]>([])
  const [activeId, setActiveId] = useState<SortInfo['id']>('')
  const t = useI18n()
  const { colors, accent, spacing } = useIOSTheme()
  const scrollViewRef = useRef<ScrollView>(null)

  useImperativeHandle(ref, () => ({
    setSource(source, activeTab) {
      scrollViewRef.current?.scrollTo({ x: 0 })
      setSortList(songlistState.sortList[source]!)
      setActiveId(activeTab)
    },
  }))

  const sorts = useMemo(() => {
    return sortList.map(s => ({ label: t(`songlist_${s.tid}`), id: s.id }))
  }, [sortList, t])

  const handleSortChange = (id: string) => {
    onSortChange(id)
    setActiveId(id)
  }

  return (
    <ScrollView
      ref={scrollViewRef}
      style={{ flexGrow: 1, flexShrink: 1 }}
      contentContainerStyle={{ alignItems: 'center', paddingRight: spacing.md }}
      keyboardShouldPersistTaps="always"
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {
        sorts.map(s => {
          const active = activeId == s.id
          return (
            <Pressable
              key={s.id}
              onPress={() => { handleSortChange(s.id) }}
              style={({ pressed }) => ({
                paddingHorizontal: 15,
                paddingVertical: 8,
                marginRight: spacing.sm,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: active ? 'transparent' : colors.glassBorder,
                backgroundColor: active ? accent : colors.glass,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <IOSText
                size={14}
                weight="600"
                color={active ? colors.onAccent : colors.label}
                numberOfLines={1}
              >{s.label}</IOSText>
            </Pressable>
          )
        })
      }
    </ScrollView>
  )
})
