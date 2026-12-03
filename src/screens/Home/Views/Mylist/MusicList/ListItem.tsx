import { memo, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'

import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import useMusicPic from '@/utils/hooks/useMusicPic'
import IOSBadge from '@/components/ios/Badge'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import type { RowInfo } from '@/utils/tools'

/** iOS 音乐行高（pt，原型 68pt / 封面 44pt） */
export const ITEM_HEIGHT = 52
const PIC_SIZE = 38
const ROW_PADDING = 16
const TEXT_GAP = 12
/** 分隔线内缩到文字起点 */
const SEPARATOR_INSET = ROW_PADDING + PIC_SIZE + TEXT_GAP

/**
 * iOS「我的列表」歌曲行：封面 + 标题 + 音源/歌手 + 时长 + 更多。
 * 与 Android 版共用 props 与 memo 比较逻辑。
 */
export default memo(({ item, index, activeIndex, onPress, onShowMenu, onLongPress, selectedList, rowInfo, isShowAlbumName, isShowInterval, isFirst = false, isLast = false, carded = false, showCover = true, onToggleSource }: {
  item: LX.Music.MusicInfo
  index: number
  activeIndex: number
  onPress: (item: LX.Music.MusicInfo, index: number) => void
  onLongPress: (item: LX.Music.MusicInfo, index: number) => void
  onShowMenu: (item: LX.Music.MusicInfo, index: number, position: { x: number, y: number, w: number, h: number }) => void
  selectedList: LX.Music.MusicInfo[]
  rowInfo: RowInfo
  isShowAlbumName: boolean
  isShowInterval: boolean
  isFirst?: boolean
  isLast?: boolean
  /** 行合并进一个圆角大卡片（我的歌单详情） */
  carded?: boolean
  /** 是否显示封面；歌单详情里改为显示序号 */
  showCover?: boolean
  /** 点击音源标签换源 */
  onToggleSource?: (item: LX.Music.MusicInfo) => void
}) => {
  const { colors, accent, hairline, withAlpha, radius } = useIOSTheme()
  const picUrl = useMusicPic(item.source, item.id, item.meta.picUrl)

  const isSelected = selectedList.includes(item)
  const quality = item.meta && 'qualitys' in item.meta ? item.meta._qualitys : null
  const format = quality
    ? quality.flac24bit ? '24bit' : (quality.flac ?? quality.ape) ? 'FLAC' : quality['320k'] ? '320K' : ''
    : ''

  const moreButtonRef = useRef<TouchableOpacity>(null)
  const handleShowMenu = () => {
    if (moreButtonRef.current?.measure) {
      moreButtonRef.current.measure((fx, fy, width, height, px, py) => {
        onShowMenu(item, index, { x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
      })
    }
  }
  const active = activeIndex == index

  const singer = `${item.singer}${isShowAlbumName && item.meta.albumName ? ` · ${item.meta.albumName}` : ''}`

  return (
    <View style={{
      width: carded ? undefined : rowInfo.rowWidth,
      alignSelf: carded ? 'stretch' : 'auto',
      height: ITEM_HEIGHT,
      marginHorizontal: carded ? 10 : 0,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isSelected
        ? withAlpha(accent, 0.12)
        : carded ? colors.cardBackground : 'transparent',
      opacity: 1,
      borderTopLeftRadius: carded && isFirst ? 18 : 0,
      borderTopRightRadius: carded && isFirst ? 18 : 0,
      borderBottomLeftRadius: carded && isLast ? 18 : 0,
      borderBottomRightRadius: carded && isLast ? 18 : 0,
    }}>
      <TouchableOpacity
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: ROW_PADDING, paddingRight: ROW_PADDING }}
        activeOpacity={0.6}
        onPress={() => { onPress(item, index) }}
        onLongPress={() => { onLongPress(item, index) }}
      >
        {showCover
          ? (
              <Image
                url={picUrl}
                style={{
                  width: PIC_SIZE,
                  height: PIC_SIZE,
                  borderRadius: 10,
                  backgroundColor: colors.tertiaryFill,
                }}
              />
            )
          : (
              <IOSText
                size={12}
                color={active ? accent : colors.tertiaryLabel}
                numberOfLines={1}
                allowFontScaling={false}
                style={{ width: 22, textAlign: 'center', lineHeight: 16 }}
              >{index + 1}</IOSText>
            )}
        <View style={{ flex: 1, marginLeft: TEXT_GAP, justifyContent: 'center' }}>
          <IOSText
            size={14}
            weight="500"
            color={active ? accent : colors.label}
            numberOfLines={1}
            allowFontScaling={false}
            style={{ lineHeight: 18 }}
          >{item.name}</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 5 }}>
            <TouchableOpacity
              disabled={!onToggleSource}
              onPress={() => { onToggleSource?.(item) }}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              accessibilityRole="button"
            >
              <IOSBadge variant="source">{item.source.toUpperCase()}</IOSBadge>
            </TouchableOpacity>
            {format
              ? (
                  <IOSText
                    size={9.5}
                    weight="700"
                    color={colors.tertiaryLabel}
                    numberOfLines={1}
                    allowFontScaling={false}
                    style={{ borderWidth: 1, borderColor: colors.tertiaryLabel, borderRadius: 4, paddingHorizontal: 4, lineHeight: 14 }}
                  >{format}</IOSText>
                )
              : null}
            <IOSText
              size={11}
              color={colors.secondaryLabel}
              numberOfLines={1}
              allowFontScaling={false}
              style={{ flexShrink: 1, lineHeight: 14 }}
            >{singer}</IOSText>
          </View>
        </View>
        {
          isShowInterval
            ? <IOSText size={11} color={colors.secondaryLabel} numberOfLines={1} allowFontScaling={false} style={{ lineHeight: 14 }}>{item.interval}</IOSText>
            : null
        }
      </TouchableOpacity>
      <TouchableOpacity
        onPress={handleShowMenu}
        ref={moreButtonRef}
        hitSlop={6}
        style={{
          width: 28,
          height: 28,
          borderRadius: radius.pill,
          marginRight: 6,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="dots-vertical" color={colors.secondaryLabel} rawSize={17} />
      </TouchableOpacity>
      {!isLast
        ? (
            <View style={{
              position: 'absolute',
              left: carded ? 16 : SEPARATOR_INSET,
              right: carded ? 16 : 0,
              bottom: 0,
              height: hairline,
              backgroundColor: colors.rowSeparator,
            }} />
          )
        : null}
    </View>
  )
}, (prevProps, nextProps) => {
  return !!(prevProps.item === nextProps.item &&
    prevProps.index === nextProps.index &&
    prevProps.isShowAlbumName === nextProps.isShowAlbumName &&
    prevProps.isShowInterval === nextProps.isShowInterval &&
    prevProps.isFirst === nextProps.isFirst &&
    prevProps.isLast === nextProps.isLast &&
    prevProps.carded === nextProps.carded &&
    prevProps.showCover === nextProps.showCover &&
    prevProps.activeIndex != nextProps.index &&
    nextProps.activeIndex != nextProps.index &&
    nextProps.selectedList.includes(nextProps.item) == prevProps.selectedList.includes(prevProps.item)
  )
})
