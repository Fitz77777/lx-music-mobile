import { memo, useRef } from 'react'
import { Pressable, View, TouchableOpacity } from 'react-native'

import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import useMusicPic from '@/utils/hooks/useMusicPic'
import IOSText from '@/components/ios/Text'
import CheckMark from '@/components/ios/CheckMark'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSettingValue } from '@/store/setting/hook'
import { usePlayerMusicInfo } from '@/store/player/hook'
import type { RowInfo } from '@/utils/tools'

/** iOS 歌曲行高（pt，原型 .srow min-height 58） */
export const ITEM_HEIGHT = 58
const PIC_SIZE = 38
/** 序号列宽（替代封面位置，与两位数字贴合） */
const INDEX_WIDTH = 22
const INDEX_GAP = 10
/** 非卡片行左右内边距（首页 / 搜索等满宽列表） */
const ROW_PADDING = 16
/** 卡片模式下由外层 margin 12 + 内边距 8 组成原型 .song-list 的 20pt 缩进 */
const CARD_MARGIN = 12
const CARD_PADDING = 8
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
 * iOS 在线歌曲行（原型 .srow）：
 * 序号 / 复选框 + 标题 16/500 + 音源标签 + 音质描边标签 + 歌手 + 更多。
 *
 * `carded` 用于歌单/专辑详情：行左缩进 20pt、无卡片底色与分隔线，
 * 与原型「歌曲列表平铺在页面上」一致；行高 58pt。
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
  /** 歌单 / 专辑详情：平铺行（无卡片底、无分隔线、左缩进 20pt） */
  carded?: boolean
  /** 多选模式：序号换成圆形复选框 */
  multiSelect?: boolean
  /** 打开歌曲菜单时原位高亮 */
  isMenuTarget?: boolean
}) => {
  const { colors, accent, spacing, hairline, radius, withAlpha } = useIOSTheme()
  const t = useI18n()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const playMusicInfo = usePlayerMusicInfo()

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
  // 原型 .srow.current：正在播放的歌曲标题用强调色
  const isCurrent = (playMusicInfo as unknown as { id?: string } | null)?.id == item.id
  const active = activeIndex == index
  const picUrl = useMusicPic(item.source, item.id, item.meta.picUrl)
  const sourceColor = getSourceColor(item.source)
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  const sourceName = t(`source_${sourceNameType}_${item.source}` as 'source_alias_wy')

  const singer = `${item.singer}${isShowAlbumName && item.meta.albumName ? ` · ${item.meta.albumName}` : ''}`
  const padding = carded ? CARD_PADDING : ROW_PADDING
  // 原型歌曲行不显示时长；详情页按原型隐藏，其它满宽列表仍遵循设置
  const showInterval = isShowInterval && !carded

  return (
    <View style={{
      width: carded ? undefined : rowInfo.rowWidth,
      alignSelf: carded ? 'stretch' : 'auto',
      height: ITEM_HEIGHT,
      marginHorizontal: carded ? CARD_MARGIN : 0,
      borderRadius: carded ? 16 : 0,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isSelected
        ? withAlpha(accent, 0.12)
        : isMenuTarget ? withAlpha(accent, 0.14) : 'transparent',
      zIndex: isMenuTarget ? 5 : 0,
      transform: isMenuTarget ? [{ scale: 1.012 }] : [{ scale: 1 }],
      shadowColor: isMenuTarget ? accent : 'transparent',
      shadowOpacity: isMenuTarget ? 0.18 : 0,
      shadowRadius: isMenuTarget ? 10 : 0,
      shadowOffset: { width: 0, height: 4 },
    }}>
      <Pressable
        style={({ pressed }) => [{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: padding,
          paddingRight: padding,
        }, pressed ? { transform: [{ scale: 0.985 }] } : null]}
        delayLongPress={420}
        onPress={() => { onPress(item, index) }}
        onLongPress={() => { onLongPress(item, index) }}
      >
        {
          multiSelect
            ? (
                <View style={{ width: INDEX_WIDTH, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: 1.5,
                    borderColor: isSelected ? accent : colors.tertiaryLabel,
                    backgroundColor: isSelected ? accent : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {isSelected ? <CheckMark size={12} color="#FFFFFF" thickness={2.6} /> : null}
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
                    size={15}
                    weight="500"
                    color={active || isCurrent ? accent : colors.tertiaryLabel}
                    numberOfLines={1}
                    allowFontScaling={false}
                    style={{ width: INDEX_WIDTH, textAlign: 'center', lineHeight: 20 }}
                  >{index + 1}</IOSText>
                )
        }
        <View style={{ flex: 1, marginLeft: showCover ? spacing.md : INDEX_GAP, justifyContent: 'center' }}>
          <IOSText
            size={16}
            weight="500"
            color={isCurrent ? accent : undefined}
            numberOfLines={1}
            allowFontScaling={false}
            style={{ lineHeight: 20 }}
          >{item.name}</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 6 }}>
            {/* 音源：平台色文字 + 12% 底色（原型 .srctag） */}
            <View style={{
              borderRadius: 4,
              paddingHorizontal: 4,
              backgroundColor: withAlpha(sourceColor, 0.12),
              flexShrink: 0,
            }}>
              <IOSText
                size={9.5}
                weight="700"
                color={sourceColor}
                numberOfLines={1}
                allowFontScaling={false}
                style={{ lineHeight: 15, letterSpacing: 0.2 }}
              >{sourceName}</IOSText>
            </View>
            {/* 音质：描边标签（原型 .qtag） */}
            {tagInfo.variant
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
                    >{tagInfo.text}</IOSText>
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
            {showSource
              ? (
                  <IOSText
                    size={13}
                    color={colors.secondaryLabel}
                    numberOfLines={1}
                    allowFontScaling={false}
                    style={{ lineHeight: 17 }}
                  >{item.source}</IOSText>
                )
              : null}
          </View>
        </View>
        {
          showInterval
            ? (
                <IOSText
                  size={12}
                  color={colors.tertiaryLabel}
                  numberOfLines={1}
                  allowFontScaling={false}
                  style={{ lineHeight: 16 }}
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
          width: 34,
          height: 34,
          borderRadius: radius.pill,
          marginRight: carded ? 4 : 6,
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
              left: showCover ? SEPARATOR_INSET_COVER : SEPARATOR_INSET_INDEX,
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
    prevProps.multiSelect === nextProps.multiSelect &&
    prevProps.isMenuTarget === nextProps.isMenuTarget &&
    nextProps.selectedList.includes(nextProps.item) == prevProps.selectedList.includes(prevProps.item)
  )
})
