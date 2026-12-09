import { forwardRef, useImperativeHandle, useRef } from 'react'
import { View } from 'react-native'

import SortTab, { type SortTabProps, type SortTabType } from './SortTab'
import SourceSelector, {
  type SourceSelectorType,
  type SourceSelectorProps,
} from './SourceSelector'
import { type Source } from '@/store/songlist/state'
import Tag, { type TagType, type TagProps } from './Tag'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from '@/components/ios/Text'
import { useI18n } from '@/lang'
import usePadMetrics from '@/utils/hooks/usePadMetrics'

export interface HeaderBarProps {
  onSortChange: SortTabProps['onSortChange']
  onTagChange: TagProps['onTagChange']
  onSourceChange: SourceSelectorProps['onSourceChange']
}

export interface HeaderBarType {
  setSource: (source: Source, sortId: string, tagName: string, tagId: string) => void
}

/** iOS 歌单广场工具条：标签筛选 + 排序胶囊 + 音源链接 */
export default forwardRef<HeaderBarType, HeaderBarProps>(({ onSortChange, onTagChange, onSourceChange }, ref) => {
  const { pagePadding, titleSize } = usePadMetrics()
  const { spacing } = useIOSTheme()
  const t = useI18n()
  const sortTabRef = useRef<SortTabType>(null)
  const tagRef = useRef<TagType>(null)
  const sourceSelectorRef = useRef<SourceSelectorType>(null)

  useImperativeHandle(ref, () => ({
    setSource(source, sortId, tagName, tagId) {
      sortTabRef.current?.setSource(source, sortId)
      tagRef.current?.setSelectedTagInfo(source, tagName, tagId)
      sourceSelectorRef.current?.setSource(source)
    },
  }), [])

  return (
    <View style={{ paddingTop: 4, paddingBottom: 8 }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: pagePadding,
      }}>
        <IOSText size={titleSize} weight="700" style={{ flex: 1, letterSpacing: -0.4 }}>{t('nav_songlist')}</IOSText>
        <SourceSelector ref={sourceSelectorRef} onSourceChange={onSourceChange} />
      </View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        paddingHorizontal: spacing.xl,
        marginTop: 12,
      }}>
        <SortTab ref={sortTabRef} onSortChange={onSortChange} />
        <Tag ref={tagRef} onTagChange={onTagChange} />
      </View>
    </View>
  )
})
