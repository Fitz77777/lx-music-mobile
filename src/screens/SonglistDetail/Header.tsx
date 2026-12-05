import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Animated, LayoutAnimation, Platform, Pressable, Text, UIManager, View } from 'react-native'

import Image from '@/components/common/Image'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useNavigationComponentDidAppear } from '@/navigation'
import { useSettingValue } from '@/store/setting/hook'
import { useListInfo } from './state'
import { useAnimateOnecNumber } from '@/utils/hooks/useAnimateNumber'
import { cleanDesc } from '@/utils'
import { useI18n } from '@/lang'
import songlistState from '@/store/songlist/state'
import ActionBar from './ActionBar'

/** 原型 .dhead .cover：120pt 方形、圆角 26 */
const PIC_SIZE = 120
/** 原型 .dhead .desc：2 行、行高 1.5 × 13 = 19.5 */
const MAX_DESC_LINES = 2
const DESC_LINE_H = 20
const DESC_MAX_H = MAX_DESC_LINES * DESC_LINE_H

/** CJK / 全角字符按 1em 估算，其余按 0.56em（略偏大，宁可少显示也不溢出） */
const CJK_CHAR_RE = /[\u1100-\u11ff\u2e80-\ua4cf\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/

interface DescLayout {
  text: string
  truncated: boolean
}

/**
 * 按容器宽度模拟换行，取前 2 行。
 * 不依赖任何文本测量事件（iOS 上 onTextLayout / 隐藏文本高度都不可靠）：
 * 字符宽度偏大估算 ⇒ 真实排版行数不会多于估算行数，截断点一定落在 2 行内。
 */
const layoutDesc = (full: string, width: number, fontSize: number): DescLayout => {
  if (!full) return { text: '', truncated: false }
  // 宽度未知时先按全文渲染，等 onLayout 回来后重算
  if (width <= fontSize) return { text: full, truncated: false }
  const avail = width - 1
  const ellipsisW = fontSize
  const widthOf = (ch: string) => CJK_CHAR_RE.test(ch) ? fontSize : fontSize * 0.56

  const lines: Array<{ start: number, end: number }> = []
  let pos = 0
  while (pos < full.length) {
    const start = pos
    let w = 0
    while (pos < full.length && full[pos] != '\n') {
      const cw = widthOf(full[pos])
      if (pos > start && w + cw > avail) break
      w += cw
      pos++
    }
    lines.push({ start, end: pos })
    if (pos >= full.length) break
    pos++ // 跳过换行符
  }
  if (lines.length <= MAX_DESC_LINES) return { text: full, truncated: false }

  const lastLine = lines[MAX_DESC_LINES - 1]
  // 最后一行是空行（含「换行后无内容」）：省略号直接落在行首
  if (full.slice(lastLine.start, lastLine.end).trim() == '') {
    return { text: full.slice(0, lastLine.start), truncated: true }
  }
  // 最后一行有文字：从行尾回退几个字，给省略号腾出位置
  let w = 0
  let end = lastLine.start
  for (let i = lastLine.start; i < lastLine.end; i++) {
    const cw = widthOf(full[i])
    if (w + cw + ellipsisW > avail) break
    w += cw
    end = i + 1
  }
  return { text: full.slice(0, end).replace(/[ \t]+$/, ''), truncated: true }
}

/** 封面下方的播放量：居中、无底色、跟随页面入场淡入 */
const PlayCount = memo(({ count }: { count: string }) => {
  const { colors } = useIOSTheme()
  const [animFade] = useAnimateOnecNumber(0, 1, 250, false)
  const [animTranslateY] = useAnimateOnecNumber(4, 0, 250, false)

  return (
    <Animated.View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      marginTop: 6,
      opacity: animFade,
      transform: [{ translateY: animTranslateY }],
    }}>
      <IOSIcon name="play" size={10} color={colors.tertiaryLabel} />
      <IOSText size={11.5} weight="500" color={colors.tertiaryLabel} numberOfLines={1} allowFontScaling={false} style={{ lineHeight: 15 }}>
        {count}
      </IOSText>
    </Animated.View>
  )
}, () => true)

const Pic = ({ componentId, playCount, imgUrl }: {
  componentId: string
  playCount: string
  imgUrl?: string
}) => {
  const { colors } = useIOSTheme()
  const [pic, setPic] = useState(imgUrl)
  const [animated, setAnimated] = useState(false)
  const info = useListInfo()

  useEffect(() => {
    if (animated) setPic(imgUrl)
  }, [imgUrl, animated])

  useNavigationComponentDidAppear(componentId, () => {
    setAnimated(true)
  })

  return (
    <View style={{ width: PIC_SIZE, alignItems: 'center' }}>
      <View style={{
        width: PIC_SIZE,
        height: PIC_SIZE,
        borderRadius: 26,
        overflow: 'hidden',
        backgroundColor: colors.tertiaryFill,
      }}>
        <Image
          nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_to_${info.id}`}
          url={pic}
          style={{ width: '100%', height: '100%' }}
        />
      </View>
      {playCount && animated ? <PlayCount count={playCount} /> : null}
    </View>
  )
}

export interface HeaderProps {
  componentId: string
}

export interface HeaderType {
  setInfo: (info: DetailInfo) => void
}
export interface DetailInfo {
  name: string
  desc: string
  playCount: string
  imgUrl?: string
}

/** iOS 歌单详情头部（原型 .dhead + .dactions）：封面/标题/作者/简介/数量 + 操作区 */
export default forwardRef<HeaderType, HeaderProps>(({ componentId }, ref) => {
  const { colors, spacing, typography, withAlpha } = useIOSTheme()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const t = useI18n()
  const insets = useSafeAreaInsets()
  const info = useListInfo()
  const [detailInfo, setDetailInfo] = useState<DetailInfo>({ name: '', desc: '', playCount: '', imgUrl: info.img })
  const [descExpanded, setDescExpanded] = useState(false)

  useEffect(() => {
    if (Platform.OS == 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true)
  }, [])

  const toggleDesc = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    setDescExpanded(v => !v)
  }

  // 简介：固定最多 2 行，超出时把省略号「…」内联在截断处（点击原地展开）
  const descWidthRef = useRef(0)
  const [descWidth, setDescWidth] = useState(0)
  const descLayout = useMemo(
    () => layoutDesc(cleanDesc(detailInfo.desc), descWidth, typography.footnote.fontSize),
    [detailInfo.desc, descWidth, typography.footnote.fontSize],
  )

  const sourceColor = getSourceColor(info.source)
  const sourceName = t(`source_${sourceNameType}_${info.source}` as 'source_alias_wy')
  const songCount = songlistState.listDetailInfo.total || Number(info.total) || 0

  useImperativeHandle(ref, () => ({
    setInfo(info) {
      setDetailInfo(info)
    },
  }), [])

  return (
    /* 二级页由页面自己管理安全区：顶部只加一次 insets.top + 6 */
    <View style={{ paddingTop: insets.top + 6 }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 20, alignItems: 'flex-start', gap: spacing.lg }}>
        <Pic componentId={componentId} playCount={detailInfo.playCount} imgUrl={detailInfo.imgUrl} />
        <View style={{ flex: 1, minWidth: 0 }} nativeID={NAV_SHEAR_NATIVE_IDS.songlistDetail_title}>
          <IOSText
            size={21}
            weight="700"
            numberOfLines={2}
            style={{ lineHeight: 27, letterSpacing: -0.2, marginBottom: 8 }}
          >{detailInfo.name}</IOSText>
          {
            info.author
              ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                    <View style={{ borderRadius: 4, paddingHorizontal: 4, backgroundColor: withAlpha(sourceColor, 0.12), flexShrink: 0 }}>
                      <IOSText size={9.5} weight="700" color={sourceColor} numberOfLines={1} allowFontScaling={false} style={{ lineHeight: 15, letterSpacing: 0.2 }}>
                        {sourceName}
                      </IOSText>
                    </View>
                    <IOSText
                      size={13}
                      weight="600"
                      color={colors.secondaryLabel}
                      numberOfLines={1}
                      allowFontScaling={false}
                      style={{ flex: 1, lineHeight: 17 }}
                    >{info.author}</IOSText>
                  </View>
                )
              : null
          }
          <Pressable
            onPress={toggleDesc}
            style={{ height: descExpanded ? undefined : DESC_MAX_H, overflow: 'hidden' }}
            onLayout={e => {
              const w = e.nativeEvent.layout.width
              if (Math.abs(w - descWidthRef.current) > 0.5) {
                descWidthRef.current = w
                setDescWidth(w)
              }
            }}
          >
            <IOSText
              variant="footnote"
              color={colors.secondaryLabel}
              numberOfLines={descExpanded ? undefined : MAX_DESC_LINES}
              style={{ lineHeight: DESC_LINE_H }}
            >
              {descExpanded ? cleanDesc(detailInfo.desc) : descLayout.text}
              {
                !descExpanded && descLayout.truncated
                  ? <Text style={{ color: colors.tertiaryLabel }}>…</Text>
                  : null
              }
            </IOSText>
          </Pressable>
          <IOSText
            size={12}
            color={colors.tertiaryLabel}
            numberOfLines={1}
            allowFontScaling={false}
            style={{ marginTop: 4, lineHeight: 16 }}
          >{t('list_song_count', { count: songCount })}</IOSText>
        </View>
      </View>
      <ActionBar />
    </View>
  )
})
