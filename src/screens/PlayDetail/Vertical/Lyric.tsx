import { memo, useMemo, useEffect, useRef, useCallback } from 'react'
import { Animated, View, FlatList, PanResponder, Platform, type FlatListProps, type GestureResponderEvent, type LayoutChangeEvent, type NativeSyntheticEvent, type NativeScrollEvent } from 'react-native'
// import { useLayout } from '@/utils/hooks'
import { type Line, useLrcPlay, useLrcSet } from '@/plugins/lyric'
import { createStyle } from '@/utils/tools'
// import { useComponentIds } from '@/store/common/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSettingValue } from '@/store/setting/hook'
import useIsPad from '@/utils/hooks/useIsPad'
import Text, { AnimatedColorText } from '@/components/common/Text'
import { setSpText } from '@/utils/pixelRatio'
import playerState from '@/store/player/state'
import { scrollTo } from '@/utils/scroll'
import PlayLine, { type PlayLineType } from '../components/PlayLine'
import KaraokeLine from '../components/KaraokeLine'
import { normalizeExtendedLyricText } from '../components/lyricText'
import { markTimeoutExitInteraction } from '@/core/player/timeoutExit'
import { closeOverlay } from '@/navigation/overlayTransition'
// import { screenkeepAwake } from '@/utils/nativeModules/utils'
// import { log } from '@/utils/log'
// import { toast } from '@/utils/tools'

type FlatListType = FlatListProps<Line>

// const useLock = () => {
//   const showCommentRef = useRef(false)


//   useEffect(() => {
//     let appstateListener = AppState.addEventListener('change', (state) => {
//       switch (state) {
//         case 'active':
//           if (showLyricRef.current && !showCommentRef.current) screenkeepAwake()
//           break
//         case 'background':
//           screenUnkeepAwake()
//           break
//       }
//     })
//     return () => {
//       appstateListener.remove()
//     }
//   }, [])
//   useEffect(() => {
//     let listener: ReturnType<typeof onNavigationComponentDidDisappearEvent>
//     showCommentRef.current = !!componentIds.comment
//     if (showCommentRef.current) {
//       if (showLyricRef.current) screenUnkeepAwake()
//       listener = onNavigationComponentDidDisappearEvent(componentIds.comment as string, () => {
//         if (showLyricRef.current && AppState.currentState == 'active') screenkeepAwake()
//       })
//     }

//     const rm = global.state_event.on('componentIdsUpdated', (ids) => {

//     })

//     return () => {
//       if (listener) listener.remove()
//     }
//   }, [])
// }

interface LineProps {
  line: Line
  lineNum: number
  activeLine: number
  activeWordIndex: number
  activeWordProgress: number
  onLayout: (lineNum: number, height: number, width: number) => void
  lrcFontSize: number
  textAlign: LX.AppSetting['playDetail.style.align']
  isPad: boolean
}
const LrcLine = memo(({ line, lineNum, activeLine, activeWordIndex, activeWordProgress, onLayout, lrcFontSize, textAlign, isPad }: LineProps) => {
  const { accent, colors: iosColors } = useIOSTheme()
  // setSpText 会按屏幕尺寸放大字号，平板上系数约 1.5，歌词会明显偏大；
  // 抵消屏幕系数（保留用户的字号设置），平板上歌词回到与手机一致的观感
  const size = useMemo(() => {
    const baseSize = lrcFontSize / 10
    if (!isPad) return baseSize
    const screenScale = setSpText(1) / (global.lx.fontSize || 1)
    return screenScale > 1 ? baseSize / screenScale : baseSize
  }, [lrcFontSize, isPad])
  const lineHeight = setSpText(size) * 1.3

  // 距离当前句几行：0 = 当前句，1 = 相邻句，其余越远越虚
  const distance = activeLine < 0 ? 99 : Math.abs(lineNum - activeLine)
  const isActive = distance == 0
  const isNear = distance == 1

  const colors = useMemo(() => {
    return isActive
      ? [accent, iosColors.secondaryLabel, 1] as const
      : [iosColors.secondaryLabel, iosColors.secondaryLabel, isNear ? 0.9 : 0.75] as const
  }, [isActive, isNear, accent, iosColors])

  // 非当前句统一保持基准字号，只有当前句放大；用 transform 缩放避免重排
  const scale = useRef(new Animated.Value(isActive ? 1.12 : 1)).current
  useEffect(() => {
    Animated.timing(scale, {
      toValue: isActive ? 1.12 : 1,
      duration: 320,
      useNativeDriver: true,
    }).start()
  }, [isActive, scale])
  // 按对齐方式确定缩放原点：左对齐从左侧放大，右对齐从右侧放大，
  // 否则当前句放大时会整体偏移，看起来像凭空多了缩进
  const transformOrigin = textAlign == 'left' ? 'left center' : textAlign == 'right' ? 'right center' : 'center'

  const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    onLayout(lineNum, nativeEvent.layout.height, nativeEvent.layout.width)
  }


  // textBreakStrategy="simple" 用于解决某些设备上字体被截断的问题
  // https://stackoverflow.com/a/72822360
  return (
    <Animated.View style={[styles.line, { transform: [{ scale }], transformOrigin }]} onLayout={handleLayout}>
      {
        lineNum == activeLine && line.words?.length
          ? (
              <Text style={{
                ...styles.lineText,
                textAlign,
                lineHeight,
                opacity: colors[2],
              }} size={size}>
                <KaraokeLine words={line.words} activeWordIndex={activeWordIndex} activeWordProgress={activeWordProgress} size={size} playedColor={colors[0]} inactiveColor={colors[1]} />
              </Text>
            )
          : (
              <AnimatedColorText style={{
                ...styles.lineText,
                textAlign,
                lineHeight,
              }} textBreakStrategy="simple" color={colors[0]} opacity={colors[2]} size={size}>{line.text}</AnimatedColorText>
            )
      }
      {
        line.extendedLyrics.map((lrc, index) => {
          const text = normalizeExtendedLyricText(lrc)
          if (!text) return null
          return (<AnimatedColorText style={{
            ...styles.lineTranslationText,
            textAlign,
            lineHeight: lineHeight * 0.8,
          }} textBreakStrategy="simple" key={index} color={colors[1]} opacity={colors[2]} size={size * 0.8}>{text}</AnimatedColorText>)
        })
      }
    </Animated.View>
  )
}, (prevProps, nextProps) => {
  if (prevProps.line !== nextProps.line) return false
  // 字号 / 对齐 / 平板布局由歌词页统一订阅后传入，变化时要刷新所有行
  if (prevProps.lrcFontSize !== nextProps.lrcFontSize ||
    prevProps.textAlign !== nextProps.textAlign ||
    prevProps.isPad !== nextProps.isPad) return false
  // 与当前句的距离变化会改变虚化程度与缩放，必须重渲染
  const prevDistance = prevProps.activeLine < 0 ? 99 : Math.abs(prevProps.activeLine - prevProps.lineNum)
  const nextDistance = nextProps.activeLine < 0 ? 99 : Math.abs(nextProps.activeLine - nextProps.lineNum)
  if (prevDistance != nextDistance) return false
  const wasActive = prevProps.activeLine == prevProps.lineNum
  const isActive = nextProps.activeLine == nextProps.lineNum
  if (wasActive || isActive) {
    return prevProps.activeLine == nextProps.activeLine &&
      prevProps.activeWordIndex == nextProps.activeWordIndex &&
      prevProps.activeWordProgress == nextProps.activeWordProgress
  }
  return true
})
const wait = async() => new Promise(resolve => setTimeout(resolve, 100))

export default ({ componentId, topPadding = 74 }: { componentId?: string, topPadding?: number }) => {
  const lyricLines = useLrcSet()
  const { line, wordIndex, wordProgress } = useLrcPlay()
  const flatListRef = useRef<FlatList>(null)
  const playLineRef = useRef<PlayLineType>(null)
  const isPauseScrollRef = useRef(true)
  const scrollTimoutRef = useRef<NodeJS.Timeout | null>(null)
  const delayScrollTimeout = useRef<NodeJS.Timeout | null>(null)
  const lineRef = useRef({ line: 0, prevLine: 0 })
  const isFirstSetLrc = useRef(true)
  const scrollInfoRef = useRef<NativeSyntheticEvent<NativeScrollEvent>['nativeEvent'] | null>(null)
  const hasManualScrolledRef = useRef(false)
  const isDraggingRef = useRef(false)
  const dragStartYRef = useRef(0)
  const touchStartYRef = useRef(0)
  const touchStartXRef = useRef(0)
  const listLayoutInfoRef = useRef<{ spaceHeight: number, lineHeights: number[] }>({ spaceHeight: 0, lineHeights: [] })
  const scrollCancelRef = useRef<(() => void) | null>(null)
  const isShowLyricProgressSetting = useSettingValue('playDetail.isShowLyricProgressSetting')
  // 歌词行会渲染几十上百个，字号 / 对齐 / 是否平板统一在这里订阅，避免每行各注册一套监听
  const lrcFontSize = useSettingValue('playDetail.vertical.style.lrcFontSize')
  const textAlign = useSettingValue('playDetail.style.align')
  const isPad = useIsPad()

  // useLock()
  // const [imgUrl, setImgUrl] = useState(null)
  // const theme = useGetter('common', 'theme')
  // const { onLayout, ...layout } = useLayout()

  // useEffect(() => {
  //   const url = playMusicInfo ? playMusicInfo.musicInfo.img : null
  //   if (imgUrl == url) return
  //   setImgUrl(url)
  // // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [playMusicInfo])

  // const imgWidth = useMemo(() => layout.width * 0.75, [layout.width])
  const handleScrollToActive = (index = lineRef.current.line) => {
    if (index < 0) return
    if (flatListRef.current) {
      // console.log('handleScrollToActive', index)
      if (scrollInfoRef.current && lineRef.current.line - lineRef.current.prevLine == 1) {
        let offset = listLayoutInfoRef.current.spaceHeight
        for (let line = 0; line < index; line++) {
          offset += listLayoutInfoRef.current.lineHeights[line]
        }
        offset += (listLayoutInfoRef.current.lineHeights[line] ?? 0) / 2
        try {
          scrollCancelRef.current = scrollTo(flatListRef.current, scrollInfoRef.current, offset - scrollInfoRef.current.layoutMeasurement.height * 0.42, 600, () => {
            scrollCancelRef.current = null
          })
        } catch {}
      } else {
        if (scrollCancelRef.current) {
          scrollCancelRef.current()
          scrollCancelRef.current = null
        }
        try {
          flatListRef.current.scrollToIndex({
            index,
            animated: true,
            viewPosition: 0.42,
          })
        } catch {}
      }
    }
  }

  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = nativeEvent.contentOffset.y
    scrollInfoRef.current = nativeEvent
    // contentOffset 变小 = 手指向下拖：歌词页首次向下拖动时直接收起播放页。
    // 用户已经手动向上翻过歌词后，向下拖动优先用于滚回顶部；回到顶部后重新允许下拉收起。
    if (isDraggingRef.current && componentId) {
      const dragged = y - dragStartYRef.current
      if (dragged < -8 && !hasManualScrolledRef.current) {
        hasManualScrolledRef.current = true
        closeOverlay(componentId)
        return
      }
      if (dragged > 8) hasManualScrolledRef.current = true
      if (y <= 1) hasManualScrolledRef.current = false
    }
    if (isPauseScrollRef.current) {
      playLineRef.current?.updateScrollInfo(nativeEvent)
    }
  }
  const handleScrollBeginDrag = () => {
    isDraggingRef.current = true
    dragStartYRef.current = scrollInfoRef.current?.contentOffset.y ?? 0
    isPauseScrollRef.current = true
    playLineRef.current?.setVisible(true)
    if (delayScrollTimeout.current) {
      clearTimeout(delayScrollTimeout.current)
      delayScrollTimeout.current = null
    }
    if (scrollTimoutRef.current) {
      clearTimeout(scrollTimoutRef.current)
      scrollTimoutRef.current = null
    }
    if (scrollCancelRef.current) {
      scrollCancelRef.current()
      scrollCancelRef.current = null
    }
  }

  const onScrollEndDrag = () => {
    isDraggingRef.current = false
    if (!isPauseScrollRef.current) return
    if (scrollTimoutRef.current) clearTimeout(scrollTimoutRef.current)
    scrollTimoutRef.current = setTimeout(() => {
      playLineRef.current?.setVisible(false)
      scrollTimoutRef.current = null
      isPauseScrollRef.current = false
      if (!playerState.isPlay) return
      handleScrollToActive()
    }, 3000)
  }

  // 歌词已经在最顶部时，ScrollView 不会再产生 contentOffset 变化；
  // 用原始触摸事件补上「在顶部继续下拉收起」这一种情况。
  const handleTouchStart = (e: GestureResponderEvent) => {
    touchStartYRef.current = e.nativeEvent.pageY
    touchStartXRef.current = e.nativeEvent.pageX
  }
  const handleTouchMove = (e: GestureResponderEvent) => {
    if (!componentId || hasManualScrolledRef.current) return
    if ((scrollInfoRef.current?.contentOffset.y ?? 0) > 1) return
    const dy = e.nativeEvent.pageY - touchStartYRef.current
    const dx = Math.abs(e.nativeEvent.pageX - touchStartXRef.current)
    if (dy > 12 && dy > dx * 1.4) {
      hasManualScrolledRef.current = true
      closeOverlay(componentId)
    }
  }
  // Android 的滚动视图在顶部不会产生负 contentOffset，原始 touch 事件也常被
  // 列表吃掉；这里在 capture 阶段接管「已在顶部继续下拉」，直接收起播放页。
  const pullDownPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      if (Platform.OS != 'android' || !componentId || hasManualScrolledRef.current) return false
      if ((scrollInfoRef.current?.contentOffset.y ?? 0) > 1) return false
      return gesture.dy > 10 && gesture.dy > Math.abs(gesture.dx) * 1.4
    },
    onPanResponderGrant: () => {
      if (!componentId) return
      hasManualScrolledRef.current = true
      closeOverlay(componentId)
    },
  }), [componentId])


  useEffect(() => {
    return () => {
      if (delayScrollTimeout.current) {
        clearTimeout(delayScrollTimeout.current)
        delayScrollTimeout.current = null
      }
      if (scrollTimoutRef.current) {
        clearTimeout(scrollTimoutRef.current)
        scrollTimoutRef.current = null
      }
      if (scrollCancelRef.current) {
        scrollCancelRef.current()
        scrollCancelRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    // linesRef.current = lyricLines
    hasManualScrolledRef.current = false
    isDraggingRef.current = false
    dragStartYRef.current = 0
    listLayoutInfoRef.current.lineHeights = []
    lineRef.current.prevLine = 0
    lineRef.current.line = 0
    if (!flatListRef.current) return
    flatListRef.current.scrollToOffset({
      offset: 0,
      animated: false,
    })
    if (!lyricLines.length) return
    playLineRef.current?.updateLyricLines(lyricLines)
    requestAnimationFrame(() => {
      if (delayScrollTimeout.current) clearTimeout(delayScrollTimeout.current)
      if (isFirstSetLrc.current) {
        isFirstSetLrc.current = false
        delayScrollTimeout.current = setTimeout(() => {
          delayScrollTimeout.current = null
          isPauseScrollRef.current = false
          handleScrollToActive()
        }, 100)
      } else {
        delayScrollTimeout.current = setTimeout(() => {
          delayScrollTimeout.current = null
          handleScrollToActive(0)
        }, 100)
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lyricLines])

  useEffect(() => {
    if (line < 0) return
    lineRef.current.prevLine = lineRef.current.line
    lineRef.current.line = line
    if (delayScrollTimeout.current) {
      clearTimeout(delayScrollTimeout.current)
      delayScrollTimeout.current = null
    }
    if (!flatListRef.current || isPauseScrollRef.current) return

    if (line - lineRef.current.prevLine != 1) {
      handleScrollToActive()
      return
    }

    delayScrollTimeout.current = setTimeout(() => {
      delayScrollTimeout.current = null
      handleScrollToActive()
    }, 600)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line])

  useEffect(() => {
    requestAnimationFrame(() => {
      playLineRef.current?.updateLayoutInfo(listLayoutInfoRef.current)
      playLineRef.current?.updateLyricLines(lyricLines)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isShowLyricProgressSetting])

  const handleScrollToIndexFailed: FlatListType['onScrollToIndexFailed'] = (info) => {
    void wait().then(() => {
      handleScrollToActive(info.index)
    })
  }

  const handleLineLayout = useCallback<LineProps['onLayout']>((lineNum, height) => {
    listLayoutInfoRef.current.lineHeights[lineNum] = height
    playLineRef.current?.updateLayoutInfo(listLayoutInfoRef.current)
  }, [])

  const handleSpaceLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    listLayoutInfoRef.current.spaceHeight = nativeEvent.layout.height
    playLineRef.current?.updateLayoutInfo(listLayoutInfoRef.current)
  }, [])

  const handlePlayLine = useCallback((time: number) => {
    playLineRef.current?.setVisible(false)
    markTimeoutExitInteraction()
    global.app_event.setProgress(time)
  }, [])

  const renderItem: FlatListType['renderItem'] = ({ item, index }) => {
    return (
      <LrcLine
        line={item}
        lineNum={index}
        activeLine={line}
        activeWordIndex={wordIndex}
        activeWordProgress={wordProgress}
        onLayout={handleLineLayout}
        lrcFontSize={lrcFontSize}
        textAlign={textAlign}
        isPad={isPad}
      />
    )
  }
  const getkey: FlatListType['keyExtractor'] = (item, index) => `${index}${item.text}`

  const spaceComponent = useMemo(() => (
    <View style={styles.space} onLayout={handleSpaceLayout}></View>
  ), [handleSpaceLayout])

  return (
    // 顶部让出歌曲信息行的高度，歌词不会被画到歌名上面
    <View style={{ flex: 1, paddingTop: topPadding }} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} {...pullDownPan.panHandlers}>
      <FlatList
        data={lyricLines}
        renderItem={renderItem}
        keyExtractor={getkey}
        style={styles.container}
        contentInsetAdjustmentBehavior="never"
        ref={flatListRef}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={spaceComponent}
        ListFooterComponent={spaceComponent}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        initialNumToRender={Math.max(line + 10, 10)}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        onScroll={handleScroll}
      />
      { isShowLyricProgressSetting ? <PlayLine ref={playLineRef} onPlayLine={handlePlayLine} /> : null }
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
    paddingLeft: 20,
    paddingRight: 20,
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  space: {
    paddingTop: '100%',
  },
  line: {
    paddingTop: 6,
    paddingBottom: 6,
    // opacity: 0,
  },
  lineText: {
    textAlign: 'center',
    // fontSize: 16,
    // lineHeight: 20,
    // paddingTop: 5,
    // paddingBottom: 5,
    // opacity: 0,
  },
  lineTranslationText: {
    textAlign: 'center',
    // fontSize: 13,
    // lineHeight: 17,
    paddingTop: 3,
    // paddingBottom: 5,
  },
})
