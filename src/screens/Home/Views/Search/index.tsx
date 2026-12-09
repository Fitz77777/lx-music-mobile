import { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { Animated, Easing, Keyboard, PanResponder, Pressable, StyleSheet, type LayoutChangeEvent, View, useWindowDimensions } from 'react-native'

// import music from '@/utils/musicSdk'
// import InsetShadow from 'react-native-inset-shadow'
// import TipList from './components/TipList'
// import MusicList from './components/MusicList'
import HeaderBar, { type HeaderBarProps, type HeaderBarType } from './HeaderBar'
import searchState, { type SearchType } from '@/store/search/state'
import searchMusicState from '@/store/search/music/state'
import searchSonglistState from '@/store/search/songlist/state'
import { getSearchSetting, saveSearchSetting } from '@/utils/data'
import { createStyle } from '@/utils/tools'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosRadius } from '@/theme/ios/tokens'
import TipList, { type TipListType } from './TipList'
import List, { type ListType } from './List'
import { addHistoryWord, setSearchText } from '@/core/search/search'
import { setNavActiveId } from '@/core/common'
import { animateSearchChrome, searchChromeProgress } from '@/navigation/searchChrome'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useNavActiveId } from '@/store/common/hook'
import { useIsPad } from '@/utils/hooks'


interface SearchInfo {
  temp_source: LX.OnlineSource
  source: LX.OnlineSource | 'all'
  searchType: 'music' | 'songlist' | 'artist' | 'album'
}

const ARTIST_ALBUM_SOURCES: Array<LX.OnlineSource | 'all'> = ['all', 'kw', 'wy', 'tx', 'kg', 'mg']

export default () => {
  const { colors } = useIOSTheme()
  const insets = useSafeAreaInsets()
  // 平板：内容区居中弹出（原型 .search-modal），不用手机那种底部面板
  const isPad = useIsPad()
  const padAnim = useRef(new Animated.Value(0)).current
  const headerBarRef = useRef<HeaderBarType>(null)
  const searchTipListRef = useRef<TipListType>(null)
  const listRef = useRef<ListType>(null)
  const layoutHeightRef = useRef<number>(0)
  const searchInfo = useRef<SearchInfo>({ temp_source: 'kw', source: 'kw', searchType: 'music' })
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    void getSearchSetting().then(info => {
      // info.type = 'music'
      searchInfo.current.temp_source = info.temp_source
      searchInfo.current.source = info.source
      searchInfo.current.searchType = info.type
      switch (info.type) {
        case 'music':
          headerBarRef.current?.setSourceList(searchMusicState.sources, info.source)
          break
        case 'songlist':
          headerBarRef.current?.setSourceList(searchSonglistState.sources, info.source)
          break
        case 'artist':
        case 'album':
          headerBarRef.current?.setSourceList(ARTIST_ALBUM_SOURCES, info.source === 'all' || !ARTIST_ALBUM_SOURCES.includes(info.source as LX.OnlineSource) ? 'all' : info.source)
          break
      }
      headerBarRef.current?.setText(searchState.searchText)
      listRef.current?.loadList(searchState.searchText, searchInfo.current.source, searchInfo.current.searchType)
    })

    const handleTypeChange = (type: SearchType) => {
      searchInfo.current.searchType = type
      void saveSearchSetting({ type })
      if (type === 'artist' || type === 'album') {
        if (!ARTIST_ALBUM_SOURCES.includes(searchInfo.current.source as LX.OnlineSource)) {
          searchInfo.current.source = 'all'
          void saveSearchSetting({ source: 'all' })
        }
        headerBarRef.current?.setSourceList(ARTIST_ALBUM_SOURCES, searchInfo.current.source)
      } else if (type === 'music') {
        headerBarRef.current?.setSourceList(searchMusicState.sources, searchInfo.current.source)
      } else {
        headerBarRef.current?.setSourceList(searchSonglistState.sources, searchInfo.current.source)
      }
      listRef.current?.loadList(searchState.searchText, searchInfo.current.source, type)
    }
    global.app_event.on('searchTypeChanged', handleTypeChange)

    return () => {
      global.app_event.off('searchTypeChanged', handleTypeChange)
    }
  }, [])


  const handleLayout = (e: LayoutChangeEvent) => {
    layoutHeightRef.current = e.nativeEvent.layout.height
  }

  const handleSourceChange: HeaderBarProps['onSourceChange'] = (source) => {
    searchInfo.current.source = source
    void saveSearchSetting({ source })
    listRef.current?.loadList(searchState.searchText, source, searchInfo.current.searchType)
  }
  const handleTipSearch: HeaderBarProps['onTipSearch'] = (text) => {
    if (!text.trim()) {
      // 清空关键字后回到历史/热词，不再显示上一次的结果
      handleHideTipList()
      listRef.current?.loadList('', searchInfo.current.source, searchInfo.current.searchType)
      return
    }
    setTimeout(() => {
      searchTipListRef.current?.search(text, layoutHeightRef.current)
    }, 500)
  }
  const handleHideTipList = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    searchTipListRef.current?.hide()
  }
  const handleSearch: HeaderBarProps['onSearch'] = (text) => {
    handleHideTipList()
    searchTipListRef.current?.search(text, layoutHeightRef.current)
    headerBarRef.current?.setText(text)
    headerBarRef.current?.blur()
    void addHistoryWord(text)
    listRef.current?.loadList(text, searchInfo.current.source, searchInfo.current.searchType)
  }
  const handleShowTipList: HeaderBarProps['onShowTipList'] = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      searchTipListRef.current?.show(layoutHeightRef.current)
    }, 500)
  }

  // 从歌曲菜单「搜索」等外部入口进入时，直接执行搜索
  useEffect(() => {
    const handler = (keyword: string) => {
      handleHideTipList()
      searchTipListRef.current?.search(keyword, layoutHeightRef.current)
      headerBarRef.current?.setText(keyword)
      headerBarRef.current?.blur()
      void addHistoryWord(keyword)
      listRef.current?.loadList(keyword, searchInfo.current.source, searchInfo.current.searchType)
    }
    global.app_event.on('searchMusic', handler)
    return () => {
      global.app_event.off('searchMusic', handler)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 搜索浮层下拉收起：顶部标题/搜索条/类型栏都能拖，结果列表仍保持自己的滚动
  const { height: windowHeight } = useWindowDimensions()
  const dragY = useRef(new Animated.Value(0)).current
  // 用面板自身高度作为收起位移：位移刚好等于可见行程，
  // 配合缓入缓出曲线，整段动画都在屏幕上看得见（固定用窗口高度会有 100+pt 白跑）
  const [sheetHeight, setSheetHeight] = useState(0)
  const hiddenY = sheetHeight > 0 ? sheetHeight : windowHeight
  /** 清空输入与结果，并把搜索范围重置回「歌曲」 */
  const resetSearchState = useCallback(() => {
    headerBarRef.current?.setText('')
    setSearchText('')
    searchInfo.current.searchType = 'music'
    void saveSearchSetting({ type: 'music' })
    global.app_event.searchTypeReset()
    listRef.current?.loadList('', searchInfo.current.source, 'music')
  }, [])

  const closeSearch = useCallback(() => {
    Keyboard.dismiss()
    if (isPad) {
      Animated.timing(padAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        resetSearchState()
        setNavActiveId('nav_recommend')
      })
      return
    }
    animateSearchChrome(false)
    Animated.timing(dragY, {
      toValue: hiddenY,
      // 整屏高度下滑，速度感取决于「位移/时长」：用缓入缓出把动作摊开到全程，
      // 看起来才和推入页收起差不多，不会前 150ms 就冲没了
      duration: 320,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      resetSearchState()
      // 不在这里复位 dragY：浮层退场动画期间若跳回原位会闪一下，
      // 等下次打开时再滑入（见下面的 activeId effect）
      setNavActiveId('nav_recommend')
    })
  }, [dragY, hiddenY, isPad, padAnim, resetSearchState])

  // 组件被卸载时把底部 Chrome 还回去，避免停留在收起状态
  useEffect(() => () => { animateSearchChrome(false, 0) }, [])

  // 平板居中模态的入场
  useEffect(() => {
    if (!isPad) return
    Animated.timing(padAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [isPad, padAnim])

  // 平板通过系统返回键等外部方式离开时，组件会直接卸载，这里兜底清理
  useEffect(() => {
    if (!isPad) return
    return () => { resetSearchState() }
  }, [isPad, resetSearchState])

  // 再次打开搜索时从下方滑入；首次挂载由标签页自己的淡入负责
  const navActiveId = useNavActiveId()
  useEffect(() => {
    if (navActiveId == 'nav_search') animateSearchChrome(true, 0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const wasActiveRef = useRef(navActiveId == 'nav_search')
  useEffect(() => {
    const isActive = navActiveId == 'nav_search'
    if (isActive && !wasActiveRef.current) {
      dragY.setValue(hiddenY)
      Animated.timing(dragY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start()
      // 底部 Chrome 跟着面板一起下沉（和进歌单详情一样）
      animateSearchChrome(true)
    } else if (!isActive && wasActiveRef.current) {
      // 不是通过 closeSearch 离开的（例如系统返回键）也要清理
      animateSearchChrome(false)
      resetSearchState()
    }
    wasActiveRef.current = isActive
  }, [dragY, hiddenY, navActiveId, resetSearchState])
  const dragPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_evt, gesture) => {
      return gesture.dy > 12 && gesture.dy > Math.abs(gesture.dx) * 1.4
    },
    onPanResponderMove: (_evt, gesture) => {
      const dy = Math.max(0, gesture.dy)
      dragY.setValue(dy)
      // Chrome 跟着手指一起回升，手感和推入页右滑返回一致
      searchChromeProgress.setValue(Math.max(0, 1 - dy / hiddenY))
    },
    onPanResponderRelease: (_evt, gesture) => {
      if (gesture.dy > 80 || gesture.vy > 0.5) {
        closeSearch()
        return
      }
      Animated.spring(dragY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 20,
        stiffness: 240,
      }).start()
      animateSearchChrome(true)
    },
  }), [closeSearch, dragY, hiddenY])

  // 下拉时背后的推荐页一起变暗/变亮，关闭过程不会露出空白背景
  // 背景变暗跟着整段下滑一起渐变，避免刚滑一点背景就全亮
  const dimOpacity = dragY.interpolate({
    inputRange: [0, hiddenY],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  })

  if (isPad) {
    return (
      <View style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: padAnim }]}>
          <Pressable style={{ flex: 1 }} onPress={closeSearch} />
        </Animated.View>
        <View pointerEvents="box-none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <Animated.View style={{
            width: '100%',
            maxWidth: 780,
            height: '100%',
            maxHeight: 620,
            borderRadius: 32,
            overflow: 'hidden',
            backgroundColor: colors.solidCard,
            opacity: padAnim,
            transform: [{ scale: padAnim.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }],
          }}>
            <BottomOverlayInsetProvider value={8}>
              <HeaderBar
                ref={headerBarRef}
                onSourceChange={handleSourceChange}
                onTipSearch={handleTipSearch}
                onSearch={handleSearch}
                onHideTipList={handleHideTipList}
                onShowTipList={handleShowTipList}
                onPullDown={closeSearch}
                onCancel={closeSearch}
                showGrabber={false}
              />
              <View
                style={styles.content}
                onLayout={handleLayout}
                onStartShouldSetResponder={() => {
                  Keyboard.dismiss()
                  return false
                }}
              >
                <TipList ref={searchTipListRef} onSearch={handleSearch} />
                <List ref={listRef} onSearch={handleSearch} />
              </View>
            </BottomOverlayInsetProvider>
          </Animated.View>
        </View>
      </View>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: dimOpacity }]}>
        <Pressable style={{ flex: 1 }} onPress={closeSearch} />
      </Animated.View>
      <Animated.View
        onLayout={e => {
          const height = e.nativeEvent.layout.height
          setSheetHeight(prev => Math.abs(prev - height) > 0.5 ? height : prev)
        }}
        style={[styles.container, {
          marginTop: 44,
          borderTopLeftRadius: iosRadius.sheetLarge,
          borderTopRightRadius: iosRadius.sheetLarge,
          overflow: 'hidden',
          backgroundColor: colors.sheetBackground,
          transform: [{ translateY: dragY }],
        }]}
        {...dragPan.panHandlers}
      >
        <BottomOverlayInsetProvider value={insets.bottom + 8}>
        <HeaderBar
          ref={headerBarRef}
          onSourceChange={handleSourceChange}
          onTipSearch={handleTipSearch}
          onSearch={handleSearch}
          onHideTipList={handleHideTipList}
          onShowTipList={handleShowTipList}
          onPullDown={closeSearch}
          onCancel={closeSearch}
        />
        <View
          style={styles.content}
          onLayout={handleLayout}
          onStartShouldSetResponder={() => {
            // 点击搜索结果区域时收起键盘，避免键盘常驻挡住列表
            Keyboard.dismiss()
            return false
          }}
        >
          <TipList ref={searchTipListRef} onSearch={handleSearch} />
          <List ref={listRef} onSearch={handleSearch} />
        </View>
        </BottomOverlayInsetProvider>
      </Animated.View>
    </View>
  )
}

const styles = createStyle({
  container: {
    width: '100%',
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
  },
})
