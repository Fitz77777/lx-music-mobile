import { memo, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'

import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import useMusicPic from '@/utils/hooks/useMusicPic'
import IOSText from '@/components/ios/Text'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import type { useI18n } from '@/lang'
import type { RowInfo } from '@/utils/tools'

/** iOS 歌曲行高（pt，原型 .srow min-height 58） */
export const ITEM_HEIGHT = 58
const PIC_SIZE = 38
const INDEX_WIDTH = 22
const INDEX_GAP = 10
/** 非卡片行左右内边距 */
const ROW_PADDING = 16
/** 卡片模式下由外层 margin 12 + 内边距 8 组成原型 .song-list 的 20pt 缩进 */
const CARD_MARGIN = 12
const CARD_PADDING = 8
/** 分隔线内缩到文字起点 */
const SEPARATOR_INSET = ROW_PADDING + PIC_SIZE + 12

/**
 * iOS「我的列表」歌曲行（原型 .srow）：
 * 序号 + 标题 16/500 + 音源标签 + 音质描边标签 + 歌手 + 更多。
 * 与在线歌曲行保持一致：详情/我的页平铺显示，不再套一层卡片底色。
 */
export default memo(({
  item,
  index,
  activeIndex,
  onPress,
  onShowMenu,
  onLongPress,
  rowInfo,
  isShowAlbumName,
  isShowInterval,
  isFirst = false,
  isLast = false,
  carded = true,
  showCover = true,
  onToggleSource,
  sourceNameType,
  indexWidth = INDEX_WIDTH,
  isSelected,
  t,
}: {
  item: LX.Music.MusicInfo
  index: number
  activeIndex: number
  onPress: (item: LX.Music.MusicInfo, index: number) => void
  onLongPress: (item: LX.Music.MusicInfo, index: number) => void
  onShowMenu: (item: LX.Music.MusicInfo, index: number, position: { x: number, y: number, w: number, h: number }) => void
  rowInfo: RowInfo
  isShowAlbumName: boolean
  isShowInterval: boolean
  isFirst?: boolean
  isLast?: boolean
  /** 详情/我的页平铺行（无卡片底、无分隔线、左缩进 20pt） */
  carded?: boolean
  /** 是否显示封面；歌单详情里改为显示序号 */
  showCover?: boolean
  /** 点击音源标签换源 */
  onToggleSource?: (item: LX.Music.MusicInfo) => void
  /** 音源名称显示方式，由列表层统一订阅 */
  sourceNameType: string
  /** 序号列宽度（按列表最大序号的位数计算） */
  indexWidth?: number
  /** 是否被多选（由列表层用 Set 判定后传入，避免每行做 O(n) 的 includes） */
  isSelected: boolean
  /** 翻译函数，由列表层统一订阅语言变化 */
  t: ReturnType<typeof useI18n>
}) => {
  const { colors, accent, hairline, withAlpha, radius } = useIOSTheme()
  const picUrl = useMusicPic(item.source, item.id, item.meta.picUrl, showCover)
  const quality = item.meta && 'qualitys' in item.meta ? item.meta._qualitys : null
  const format = quality
    ? quality.flac24bit ? '24bit' : (quality.flac ?? quality.ape) ? 'FLAC' : quality['320k'] ? '320K' : ''
    : ''

  const moreButtonRef = useRef<TouchableOpacity>(null)
  const handleShowMenu = () => {
    if (moreButtonRef.current?.measureInWindow) {
      moreButtonRef.current.measureInWindow((x, y, width, height) => {
        onShowMenu(item, index, { x: Math.ceil(x), y: Math.ceil(y), w: Math.ceil(width), h: Math.ceil(height) })
      })
    }
  }
  const active = activeIndex == index

  const singer = `${item.singer}${isShowAlbumName && item.meta.albumName ? ` · ${item.meta.albumName}` : ''}`
  const isLocal = item.source == 'local'
  const sourceColor = getSourceColor(item.source)
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  const sourceName = isLocal ? t('source_local') : t(`source_${sourceNameType}_${item.source}` as 'source_alias_wy')
  const padding = carded ? CARD_PADDING : ROW_PADDING
  // 所有歌曲列表都展示时长（受「列表显示时长」设置控制）
  const showInterval = isShowInterval && !!item.interval

  return (
    <View style={{
      width: carded ? undefined : rowInfo.rowWidth,
      alignSelf: carded ? 'stretch' : 'auto',
      height: ITEM_HEIGHT,
      marginHorizontal: carded ? CARD_MARGIN : 0,
      borderRadius: carded ? 16 : 0,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isSelected ? withAlpha(accent, 0.12) : 'transparent',
    }}>
      <TouchableOpacity
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: padding, paddingRight: padding }}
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
                size={15}
                weight="500"
                color={active ? accent : colors.tertiaryLabel}
                numberOfLines={1}
                allowFontScaling={false}
                style={{ width: indexWidth, textAlign: 'center', lineHeight: 20 }}
              >{index + 1}</IOSText>
            )}
        <View style={{ flex: 1, marginLeft: showCover ? 12 : INDEX_GAP, justifyContent: 'center' }}>
          <IOSText
            size={16}
            weight="500"
            color={active ? accent : colors.label}
            numberOfLines={1}
            allowFontScaling={false}
            style={{ lineHeight: 20 }}
          >{item.name}</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 6 }}>
            {/* 音源：平台色文字 + 12% 底色（原型 .srctag） */}
            <TouchableOpacity
              disabled={!onToggleSource || isLocal}
              onPress={() => { onToggleSource?.(item) }}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              accessibilityRole="button"
              style={{ flexShrink: 0 }}
            >
              <View style={{
                borderRadius: 4,
                paddingHorizontal: 4,
                backgroundColor: isLocal ? colors.fill : withAlpha(sourceColor, 0.12),
              }}>
                <IOSText
                  size={9.5}
                  weight="700"
                  color={isLocal ? colors.secondaryLabel : sourceColor}
                  numberOfLines={1}
                  allowFontScaling={false}
                  style={{ lineHeight: 15, letterSpacing: 0.2 }}
                >{sourceName}</IOSText>
              </View>
            </TouchableOpacity>
            {format
              ? (
                  <View style={{
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: colors.tertiaryLabel,
                    paddingHorizontal: 4,
                    flexShrink: 0,
                  }}>
                    <IOSText
                      size={9}
                      weight="700"
                      color={colors.tertiaryLabel}
                      numberOfLines={1}
                      allowFontScaling={false}
                      style={{ lineHeight: 12, letterSpacing: 0.3 }}
                    >{format}</IOSText>
                  </View>
                )
              : null}
            <IOSText
              size={13}
              color={colors.secondaryLabel}
              numberOfLines={1}
              allowFontScaling={false}
              style={{ flexShrink: 1, lineHeight: 17 }}
            >{singer}</IOSText>
          </View>
        </View>
        {
          showInterval
            ? <IOSText size={12} color={colors.tertiaryLabel} numberOfLines={1} allowFontScaling={false} style={{ lineHeight: 16 }}>{item.interval}</IOSText>
            : null
        }
      </TouchableOpacity>
      <TouchableOpacity
        onPress={handleShowMenu}
        ref={moreButtonRef}
        hitSlop={10}
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.pill,
          marginRight: carded ? 2 : 4,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="dots-vertical" color={colors.secondaryLabel} rawSize={18} />
      </TouchableOpacity>
      {!carded && !isLast
        ? (
            <View style={{
              position: 'absolute',
              left: SEPARATOR_INSET,
              right: 0,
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
    prevProps.sourceNameType === nextProps.sourceNameType &&
    prevProps.indexWidth === nextProps.indexWidth &&
    prevProps.activeIndex != nextProps.index &&
    nextProps.activeIndex != nextProps.index &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.t === nextProps.t
  )
})
