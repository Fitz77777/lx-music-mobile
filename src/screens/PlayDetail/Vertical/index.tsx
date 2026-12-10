import { memo, useState, useRef, useMemo, useEffect } from 'react'
import { Animated, Easing, PanResponder, Platform, Pressable, View, AppState } from 'react-native'

import Header from './components/Header'
// import Aside from './components/Aside'
// import Main from './components/Main'
import Player from './Player'
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view'
import Pic from './Pic'
import Lyric from './Lyric'
import PlayBackground from './components/PlayBackground'
import CoverArt from '@/components/ios/CoverArt'
import IOSText from '@/components/ios/Text'
import { usePlayerMusicInfo, usePlayMusicInfo, usePlayQuality } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { getMusicFormat, getQualityFormat } from '../format'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import { createStyle } from '@/utils/tools'
import { closeOverlay } from '@/navigation/overlayTransition'
// import { useTheme } from '@/store/theme/hook'

const LyricPage = ({ activeIndex, componentId }: { activeIndex: number, componentId: string }) => {
  const initedRef = useRef(false)
  const lyric = useMemo(() => <Lyric componentId={componentId} />, [componentId])
  switch (activeIndex) {
    // case 3:
    case 1:
      if (!initedRef.current) initedRef.current = true
      return lyric
    default:
      return initedRef.current ? lyric : null
  }
  // return activeIndex == 0 || activeIndex == 1 ? setting : null
}

// global.iskeep = false
export default memo(({ componentId }: { componentId: string }) => {
  // const theme = useTheme()
  const [pageIndex, setPageIndex] = useState(0)
  const musicInfo = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const { colors } = useIOSTheme()
  const playQuality = usePlayQuality()
  const qualitySetting = useSettingValue('player.playQuality')
  // 优先用实际解析到的音质；链接还没出来时用设置里选的音质，而不是歌曲最高可用音质
  const format = getQualityFormat(playQuality) || getMusicFormat(playMusicInfo.musicInfo, qualitySetting)
  const stage = useRef(new Animated.Value(1)).current

  // 封面 / 歌词切换：当前舞台缩放淡出，切换后放大淡入（原型 5.3）
  const switchView = (target: number) => {
    Animated.parallel([
      Animated.timing(stage, { toValue: 0.4, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => {
      pagerViewRef.current?.setPage(target)
      Animated.parallel([
        Animated.spring(stage, { toValue: 1, useNativeDriver: true, damping: 18, stiffness: 220, mass: 0.9 }),
      ]).start()
    })
  }
  const showLyricRef = useRef(false)
  const pageIndexRef = useRef(0)
  const pagerViewRef = useRef<PagerView>(null)

  // Android：封面页上的下拉由这里接管，避免 PagerView 吃掉纵向手势
  const pullDownPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      if (Platform.OS != 'android') return false
      return pageIndexRef.current == 0 &&
        gesture.dy > 10 && gesture.dy > Math.abs(gesture.dx) * 1.4
    },
    onPanResponderGrant: () => {
      closeOverlay(componentId)
    },
  }), [componentId])

  const onPageSelected = ({ nativeEvent }: PagerViewOnPageSelectedEvent) => {
    setPageIndex(nativeEvent.position)
    pageIndexRef.current = nativeEvent.position
    showLyricRef.current = nativeEvent.position == 1
    if (showLyricRef.current) {
      screenkeepAwake()
    } else {
      screenUnkeepAwake()
    }
  }

  useEffect(() => {
    let appstateListener = AppState.addEventListener('change', (state) => {
      switch (state) {
        case 'active':
          if (showLyricRef.current && !commonState.componentIds.comment) screenkeepAwake()
          break
        case 'background':
          screenUnkeepAwake()
          break
      }
    })

    const handleComponentIdsChange = (ids: CommonState['componentIds']) => {
      if (ids.comment) screenUnkeepAwake()
      else if (AppState.currentState == 'active') screenkeepAwake()
    }

    global.state_event.on('componentIdsUpdated', handleComponentIdsChange)

    return () => {
      global.state_event.off('componentIdsUpdated', handleComponentIdsChange)
      appstateListener.remove()
      screenUnkeepAwake()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <PlayBackground />
      <Header />
      <View style={styles.container}>
        <Animated.View style={{
          flex: 1,
          opacity: stage.interpolate({ inputRange: [0.4, 1], outputRange: [0.25, 1], extrapolate: 'clamp' }),
          transform: [{ scale: stage.interpolate({ inputRange: [0.4, 1], outputRange: [0.94, 1], extrapolate: 'clamp' }) }],
        }}>
        <View style={{ flex: 1 }} {...pullDownPan.panHandlers}>
        <PagerView
          ref={pagerViewRef}
          onPageSelected={onPageSelected}
          // onPageScrollStateChanged={onPageScrollStateChanged}
          style={styles.pagerView}
        >
          <View collapsable={false}>
            <Pic componentId={componentId} onShowLyrics={() => { switchView(1) }} />
          </View>
          <View collapsable={false}>
            <LyricPage activeIndex={pageIndex} componentId={componentId} />
            {pageIndex == 1
              ? (
                  <View
                    style={{
                      position: 'absolute',
                      left: 20,
                      right: 20,
                      top: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                    }}
                    pointerEvents="box-none"
                  >
                    <Pressable
                      onPress={() => { switchView(0) }}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}
                    >
                      <CoverArt url={musicInfo.pic ?? undefined} seed={musicInfo.name} size={44} radius={12} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <IOSText size={15} weight="600" numberOfLines={1}>{musicInfo.name}</IOSText>
                        <IOSText size={12} color="rgba(60,60,67,0.62)" numberOfLines={1} style={{ marginTop: 2 }}>
                          {musicInfo.singer}
                        </IOSText>
                      </View>
                    </Pressable>
                    {format
                      ? (
                          <IOSText
                            size={10.5}
                            weight="700"
                            color={colors.tertiaryLabel}
                            numberOfLines={1}
                            allowFontScaling={false}
                            style={{
                              borderWidth: 1,
                              borderColor: colors.rowSeparator,
                              borderRadius: 6,
                              paddingHorizontal: 7,
                              paddingVertical: 3,
                              marginLeft: 'auto',
                            }}
                          >{format}</IOSText>
                        )
                      : null}
                  </View>
                )
              : null}
          </View>
        </PagerView>
        </View>
        </Animated.View>
        {/* <View style={styles.pageIndicator} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pageIndicator}>
          <View style={{ ...styles.pageIndicatorItem, backgroundColor: pageIndex == 0 ? theme['c-primary-light-100-alpha-700'] : theme['c-primary-alpha-900'] }}></View>
          <View style={{ ...styles.pageIndicatorItem, backgroundColor: pageIndex == 1 ? theme['c-primary-light-100-alpha-700'] : theme['c-primary-alpha-900'] }}></View>
        </View> */}
        <Player />
      </View>
    </>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  pagerView: {
    flex: 1,
  },
  // pageIndicator: {
  //   flex: 0,
  //   flexDirection: 'row',
  //   justifyContent: 'center',
  //   paddingTop: 10,
  //   // backgroundColor: 'rgba(0,0,0,0.1)',
  // },
  // pageIndicatorItem: {
  //   height: 3,
  //   width: '5%',
  //   marginLeft: 2,
  //   marginRight: 2,
  //   borderRadius: 2,
  // },
})
