import { memo, useRef } from 'react'
import { Pressable, View, TouchableOpacity } from 'react-native'

import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import useMusicPic from '@/utils/hooks/useMusicPic'
import IOSBadge from '@/components/ios/Badge'
import IOSText from '@/components/ios/Text'
import CheckMark from '@/components/ios/CheckMark'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import type { RowInfo } from '@/utils/tools'

/** iOS 歌曲行高（pt）：锁定 52pt 以保证 iPhone 17 首屏密度 */
export const ITEM_HEIGHT = 52
const PIC_SIZE = 38
/** 序号列宽（替代封面位置，压缩到与两位数字贴合） */
const INDEX_WIDTH = 22
const INDEX_GAP = 10
const ROW_PADDING = 16
/** 分隔线内缩到文字起点 */
const SEPARATOR_INSET_COVER = ROW_PADDING + PIC_SIZE + 12
const SEPARATOR_INSET_INDEX = ROW_PADDING + INDEX_WIDTH + INDEX_GAP

const useQualityTag = (musicInfo: LX.Music.MusicInfoOnline) => {
  const t = useI18n()
  const info: { variant: 'sq' | 'hq' | 'bit' | null, text: string } = { variant: null, text: '' }
  if (musicInfo.meta._qualitys.flac24bit) {
    info.variant = 'bit'
    info.text = t('quality_lossless_24bit')
  } else if (musicInfo.meta._qualitys.flac ?? musicInfo.meta._qualitys.ape) {
    info.variant = 'sq'
    info.text = t('quality_lossless')
  } else if (musicInfo.meta._qualitys['320k']) {
    info.variant = 'hq'
    info.text = t('quality_high_quality')
  }
  return info
}

/**
 * iOS 在线歌曲行：封面 / 序号 + 标题 + 音质徽标/音源/歌手 + 时长 + 更多。
 * 歌曲行固定 52pt，标题 14/18、副标题 11/14，单行不缩放。
 * carded 模式下多行合并进一个圆角卡片，行间只保留 hairline 分隔线。
 */
export default memo(({
  item,
  index,
  activeIndex = -1,
  onPress,
  onShowMenu,
  onLongPress,
  selectedList,
  rowInfo,
  isShowAlbumName,
  isShowInterval,
  showSource,
  showCover = true,
  isFirst = false,
  isLast = false,
  carded = false,
  multiSelect = false,
  isMenuTarget = false,
}: {
  item: LX.Music.MusicInfoOnline
  index: number
  activeIndex?: number
  showSource?: boolean
  onPress: (item: LX.Music.MusicInfoOnline, index: number) => void
  onLongPress: (item: LX.Music.MusicInfoOnline, index: number) => void
  onShowMenu: (item: LX.Music.MusicInfoOnline, index: number, position: { x: number, y: number, w: number, h: number }) => void
  selectedList: LX.Music.MusicInfoOnline[]
  rowInfo: RowInfo
  isShowAlbumName: boolean
  isShowInterval: boolean
  /** 是否展示封面（否则展示序号） */
  showCover?: boolean
  isFirst?: boolean
  isLast?: boolean
  /** 行合并进一个圆角大卡片（歌单详情） */
  carded?: boolean
  /** 多选模式：序号换成圆形复选框 */
  multiSelect?: boolean
  /** 打开歌曲菜单时原位高亮 */
  isMenuTarget?: boolean
}) => {
  const { colors, accent, spacing, hairline, withAlpha, radius } = useIOSTheme()

  const isSelected = selectedList.includes(item)

  const moreButtonRef = useRef<TouchableOpacity>(null)
  const handleShowMenu = () => {
    if (moreButtonRef.current?.measure) {
      moreButtonRef.current.measure((fx, fy, width, height, px, py) => {
        onShowMenu(item, index, { x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
      })
    }
  }
  const tagInfo = useQualityTag(item)
  const active = activeIndex == index
  const picUrl = useMusicPic(item.source, item.id, item.meta.picUrl)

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
        : isMenuTarget ? withAlpha(accent, 0.14) : carded ? colors.cardBackground : 'transparent',
      zIndex: isMenuTarget ? 5 : 0,
      transform: isMenuTarget ? [{ scale: 1.012 }] : [{ scale: 1 }],
      shadowColor: isMenuTarget ? accent : 'transparent',
      shadowOpacity: isMenuTarget ? 0.18 : 0,
      shadowRadius: isMenuTarget ? 10 : 0,
      shadowOffset: { width: 0, height: 4 },
      borderTopLeftRadius: carded && isFirst ? 18 : 0,
      borderTopRightRadius: carded && isFirst ? 18 : 0,
      borderBottomLeftRadius: carded && isLast ? 18 : 0,
      borderBottomRightRadius: carded && isLast ? 18 : 0,
    }}>
      <Pressable
        style={({ pressed }) => [{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: ROW_PADDING,
          paddingRight: ROW_PADDING,
        }, pressed ? { transform: [{ scale: 0.97 }] } : null]}
        delayLongPress={420}
        onPress={() => { onPress(item, index) }}
        onLongPress={() => { onLongPress(item, index) }}
      >
        {
          multiSelect
            ? (
                <View style={{ width: INDEX_WIDTH, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 1.5,
                    borderColor: isSelected ? accent : colors.tertiaryLabel,
                    backgroundColor: isSelected ? accent : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {isSelected ? <CheckMark size={11} color="#FFFFFF" thickness={2.6} /> : null}
                  </View>
                </View>
              )
            : showCover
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
                    style={{ width: INDEX_WIDTH, textAlign: 'center', lineHeight: 16 }}
                  >{index + 1}</IOSText>
                )
        }
        <View style={{ flex: 1, marginLeft: showCover ? spacing.md : INDEX_GAP, justifyContent: 'center' }}>
          <IOSText
            size={14}
            weight="500"
            numberOfLines={1}
            allowFontScaling={false}
            style={{ lineHeight: 18 }}
          >{item.name}</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 5 }}>
            {tagInfo.variant ? <IOSBadge variant={tagInfo.variant}>{tagInfo.text}</IOSBadge> : null}
            {showSource ? <IOSBadge variant="source">{item.source}</IOSBadge> : null}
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
            ? (
                <IOSText
                  size={11}
                  color={colors.secondaryLabel}
                  numberOfLines={1}
                  allowFontScaling={false}
                  style={{ lineHeight: 14 }}
                >{item.interval}</IOSText>
              )
            : null
        }
      </Pressable>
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
              left: carded ? 16 : (showCover ? SEPARATOR_INSET_COVER : SEPARATOR_INSET_INDEX),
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
    prevProps.multiSelect === nextProps.multiSelect &&
    prevProps.isMenuTarget === nextProps.isMenuTarget &&
    nextProps.selectedList.includes(nextProps.item) == prevProps.selectedList.includes(prevProps.item)
  )
})
