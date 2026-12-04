import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'

import songlistState, { type SortInfo, type Source } from '@/store/songlist/state'
import { useI18n } from '@/lang'
import IOSSegmentedControl from '@/components/ios/SegmentedControl'

/** 与右侧标签胶囊同高，保证同一行高度一致 */
const SORT_HEIGHT = 34
/** 固定分段宽度：排序只有 2～5 项，不再拉伸整行，留给右侧标签 */
const SORT_SEGMENT_WIDTH = 48

export interface SortTabProps {
  onSortChange: (id: string) => void
}

export interface SortTabType {
  setSource: (source: Source, activeTab: SortInfo['id']) => void
}

/**
 * iOS 歌单排序：系统分段控件（和搜索页的「歌曲/歌单/歌手」同款），
 * 分段数量随音源变化（2～5 个），高度与标签筛选胶囊对齐。
 */
export default forwardRef<SortTabType, SortTabProps>(({ onSortChange }, ref) => {
  const [sortList, setSortList] = useState<SortInfo[]>([])
  const [activeId, setActiveId] = useState<SortInfo['id']>('')
  const t = useI18n()

  useImperativeHandle(ref, () => ({
    setSource(source, activeTab) {
      setSortList(songlistState.sortList[source]!)
      setActiveId(activeTab)
    },
  }))

  const sorts = useMemo(() => {
    return sortList.map(s => ({ label: t(`songlist_${s.tid}`), id: s.id }))
  }, [sortList, t])

  const selectedIndex = Math.max(0, sorts.findIndex(s => s.id == activeId))

  if (!sorts.length) return null

  return (
    <IOSSegmentedControl
      values={sorts.map(s => s.label)}
      selectedIndex={selectedIndex}
      onChange={index => {
        const next = sorts[index]
        if (!next || next.id == activeId) return
        onSortChange(next.id)
        setActiveId(next.id)
      }}
      height={SORT_HEIGHT}
      segmentWidth={SORT_SEGMENT_WIDTH}
    />
  )
})
