import { useCallback, useMemo, useRef, useEffect } from 'react'
import { Animated, Easing, Keyboard, PanResponder, Pressable, StyleSheet, type LayoutChangeEvent, View } from 'react-native'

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
import TipList, { type TipListType } from './TipList'
import List, { type ListType } from './List'
import { addHistoryWord } from '@/core/search/search'
import { setNavActiveId } from '@/core/common'
import { useNavActiveId } from '@/store/common/hook'


interface SearchInfo {
  temp_source: LX.OnlineSource
  source: LX.OnlineSource | 'all'
  searchType: 'music' | 'songlist' | 'artist' | 'album'
}

const ARTIST_ALBUM_SOURCES: Array<LX.OnlineSource | 'all'> = ['all', 'kw', 'wy', 'tx', 'kg', 'mg']

export default () => {
  const { colors } = useIOSTheme()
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
  const dragY = useRef(new Animated.Value(0)).current
  const closeSearch = useCallback(() => {
    Keyboard.dismiss()
    Animated.timing(dragY, {
      toValue: 520,
      duration: 180,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      // 不在这里复位 dragY：浮层退场动画期间若跳回原位会闪一下，
      // 等下次打开时再滑入（见下面的 activeId effect）
      setNavActiveId('nav_recommend')
    })
  }, [dragY])

  // 再次打开搜索时从下方滑入；首次挂载由标签页自己的淡入负责
  const navActiveId = useNavActiveId()
  const wasActiveRef = useRef(navActiveId == 'nav_search')
  useEffect(() => {
    const isActive = navActiveId == 'nav_search'
    if (isActive && !wasActiveRef.current) {
      dragY.setValue(520)
      Animated.timing(dragY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start()
    }
    wasActiveRef.current = isActive
  }, [dragY, navActiveId])
  const dragPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_evt, gesture) => {
      return gesture.dy > 12 && gesture.dy > Math.abs(gesture.dx) * 1.4
    },
    onPanResponderMove: (_evt, gesture) => {
      dragY.setValue(Math.max(0, gesture.dy))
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
    },
  }), [closeSearch, dragY])

  // 下拉时背后的推荐页一起变暗/变亮，关闭过程不会露出空白背景
  const dimOpacity = dragY.interpolate({
    inputRange: [0, 320],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  })

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: dimOpacity }]}>
        <Pressable style={{ flex: 1 }} onPress={closeSearch} />
      </Animated.View>
      <Animated.View
        style={[styles.container, {
          marginTop: 44,
          borderTopLeftRadius: 40,
          borderTopRightRadius: 40,
          overflow: 'hidden',
          backgroundColor: colors.sheetBackground,
          transform: [{ translateY: dragY }],
        }]}
        {...dragPan.panHandlers}
      >
        <HeaderBar
          ref={headerBarRef}
          onSourceChange={handleSourceChange}
          onTipSearch={handleTipSearch}
          onSearch={handleSearch}
          onHideTipList={handleHideTipList}
          onShowTipList={handleShowTipList}
          onPullDown={closeSearch}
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
