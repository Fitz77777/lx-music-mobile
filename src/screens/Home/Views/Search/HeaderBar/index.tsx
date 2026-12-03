import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Pressable, View, type View as ViewType } from 'react-native'

import IOSPopover from '@/components/ios/Popover'
import IOSSourcePill from '@/components/ios/SourcePill'
import IOSSearchBar, { type SearchBarType } from '@/components/ios/SearchBar'
import IOSText from '@/components/ios/Text'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useSourceListI18n } from '@/components/SourceSelector'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import SearchTypeSelector from '../SearchTypeSelector'
import { type Source as MusicSource } from '@/store/search/music/state'
import { type Source as SonglistSource } from '@/store/search/songlist/state'

type Sources = Readonly<Array<MusicSource | SonglistSource>>

export interface HeaderBarProps {
  onSourceChange: (source: Sources[number]) => void
  onTipSearch: (text: string) => void
  onSearch: (text: string) => void
  onHideTipList: () => void
  onShowTipList: () => void
}

export interface HeaderBarType {
  setSourceList: (list: Sources, source: Sources[number]) => void
  setText: (text: string) => void
  blur: () => void
}

/**
 * iOS 搜索栏：系统搜索框 + 音源下拉（原型 .src-pop）。
 * 保持与 Android 版相同的 ref API，搜索页逻辑无需改动。
 */
export default forwardRef<HeaderBarType, HeaderBarProps>(({
  onSourceChange,
  onTipSearch,
  onSearch,
  onHideTipList,
  onShowTipList,
}, ref) => {
  const { colors, accent, spacing } = useIOSTheme()
  const t = useI18n()
  const searchBarRef = useRef<SearchBarType>(null)
  const [text, setText] = useState('')
  const [sources, setSources] = useState<Sources>([])
  const [source, setSource] = useState<Sources[number]>('kw')
  const [popoverVisible, setPopoverVisible] = useState(false)
  const sourceAnchorRef = useRef<ViewType>(null)

  const sourceList = useSourceListI18n(sources)
  const activeSourceLabel = sourceList.find(item => item.action == source)?.label ?? ''

  useImperativeHandle(ref, () => ({
    setSourceList(list, activeSource) {
      setSources(list)
      setSource(activeSource)
    },
    setText(text) {
      setText(text)
    },
    blur() {
      searchBarRef.current?.blur()
    },
  }), [])

  const handleChangeText = (text: string) => {
    setText(text)
    onTipSearch(text.trim())
  }

  const handleSubmit = (text: string) => {
    onSearch(text)
  }

  const handleShowSourceMenu = () => {
    if (!sourceList.length) return
    setPopoverVisible(true)
  }

  const sourceItems = useMemo(() => {
    return sourceList.map(item => ({
      key: item.action,
      label: item.label,
      color: getSourceColor(item.action),
      selected: item.action == source,
    }))
  }, [sourceList, source])

  return (
    <View style={{ backgroundColor: 'transparent' }}>
      <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.tertiaryLabel, opacity: 0.4, alignSelf: 'center', marginTop: 8, marginBottom: 10 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, marginBottom: 14 }}>
        <IOSText size={30} weight="700" style={{ flex: 1, letterSpacing: -0.3 }}>{t('nav_search')}</IOSText>
        <Pressable
          onPress={() => { setNavActiveId('nav_recommend') }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('cancel')}
          style={{ paddingVertical: 6, paddingHorizontal: 4 }}
        >
          <IOSText size={17} color={accent}>{t('cancel')}</IOSText>
        </Pressable>
      </View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingBottom: 14,
      }}>
        <IOSSearchBar
          ref={searchBarRef}
          value={text}
          onChangeText={handleChangeText}
          onSubmit={handleSubmit}
          onFocus={onShowTipList}
          onBlur={onHideTipList}
          style={{ flex: 1 }}
        />
        <IOSSourcePill
          source={source}
          label={activeSourceLabel}
          anchorRef={sourceAnchorRef}
          onPress={handleShowSourceMenu}
          disabled={!sourceList.length}
          open={popoverVisible}
          style={{ marginLeft: 10 }}
        />
        <IOSPopover
          visible={popoverVisible}
          anchorRef={sourceAnchorRef}
          items={sourceItems}
          onClose={() => { setPopoverVisible(false) }}
          onSelect={key => {
            setPopoverVisible(false)
            const next = key as Sources[number]
            setSource(next)
            onSourceChange(next)
          }}
        />
      </View>
      <SearchTypeSelector />
      <SearchTypeSelector visible={text.trim().length > 0} />
    </View>
  )
})
