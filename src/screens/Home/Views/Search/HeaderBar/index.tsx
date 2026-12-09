import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { PanResponder, Pressable, View, type View as ViewType } from 'react-native'

import IOSPopover from '@/components/ios/Popover'
import IOSSearchBar, { type SearchBarType } from '@/components/ios/SearchBar'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import { withAlpha } from '@/theme/ios/tokens'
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
  /** 在头部下拉时收起搜索浮层 */
  onPullDown?: () => void
  /** 点右上角「取消」：收起浮层并清理搜索状态 */
  onCancel?: () => void
  /** 是否绘制顶部拖动条（平板居中模态不需要），默认 true */
  showGrabber?: boolean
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
  onPullDown,
  onCancel,
  showGrabber = true,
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

  const pullPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      return gesture.dy > 12 && gesture.dy > Math.abs(gesture.dx) * 1.4
    },
    onPanResponderRelease: (_evt, gesture) => {
      if (gesture.dy > 70 || gesture.vy > 0.4) onPullDown?.()
    },
  }), [onPullDown])

  return (
    <View style={{ backgroundColor: 'transparent' }} {...pullPan.panHandlers}>
      {showGrabber
        ? <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.tertiaryLabel, opacity: 0.4, alignSelf: 'center', marginTop: 8, marginBottom: 10 }} />
        : <View style={{ height: 14 }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, marginBottom: 14 }}>
        <IOSText size={30} weight="700" style={{ flex: 1, letterSpacing: -0.3 }}>{t('nav_search')}</IOSText>
        <Pressable
          onPress={() => { if (onCancel) onCancel(); else setNavActiveId('nav_recommend') }}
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
          rightAccessoryWidth={100}
          rightAccessory={
            sourceList.length
              ? (
                  <Pressable
                    ref={sourceAnchorRef}
                    onPress={handleShowSourceMenu}
                    hitSlop={6}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      width: '100%',
                      height: 24,
                      paddingHorizontal: 8,
                      borderRadius: 7,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      backgroundColor: withAlpha(getSourceColor(source), 0.12),
                      opacity: pressed ? 0.65 : 1,
                    })}
                  >
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: getSourceColor(source) }} />
                    <IOSText
                      size={10.5}
                      weight="600"
                      color={getSourceColor(source)}
                      numberOfLines={1}
                      style={{ maxWidth: 66 }}
                    >{activeSourceLabel}</IOSText>
                    <IOSIcon
                      name="chevron-right"
                      size={10}
                      color={getSourceColor(source)}
                      style={{ transform: [{ rotate: '90deg' }] }}
                    />
                  </Pressable>
                )
              : null
          }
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
    </View>
  )
})
