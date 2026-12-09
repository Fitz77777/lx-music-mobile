import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native'
import Search from '../Views/Search'
import Recommend from '../Views/Recommend'
import SongList from '../Views/SongList'
import Mylist from '../Views/Mylist'
import Leaderboard from '../Views/Leaderboard'
import Setting from '../Views/Setting'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import { useNavActiveId } from '@/store/common/hook'
import { closeSettings } from '@/navigation/settingsSwipe'
import { createStyle } from '@/utils/tools'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { useIsPad } from '@/utils/hooks'
import { setNavActiveId } from '@/core/common'

const hideKeys = [
  'list.isShowAlbumName',
  'list.isShowInterval',
] as Readonly<Array<keyof LX.AppSetting>>
// 主题变化不卸载页面：页面都订阅了 useIOSTheme，颜色会直接重渲染。
// 原来在设置页里改主题会卸载背景页，导致右滑返回时设置页下面是一片空白。

const RecommendPage = () => {
  const [visible, setVisible] = useState(commonState.navActiveId == 'nav_recommend')
  const component = useMemo(() => <Recommend />, [])
  useEffect(() => {
    let currentId: CommonState['navActiveId'] = commonState.navActiveId
    const handleNavIdUpdate = (id: CommonState['navActiveId']) => {
      currentId = id
      if (id == 'nav_recommend') {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      }
    }
    const handleHide = () => {
      if (currentId != 'nav_setting') return
      setVisible(false)
    }
    const handleConfigUpdated = (keys: Array<keyof LX.AppSetting>) => {
      if (keys.some(k => hideKeys.includes(k))) handleHide()
    }
    global.state_event.on('navActiveIdUpdated', handleNavIdUpdate)
    global.state_event.on('languageChanged', handleHide)
    global.state_event.on('configUpdated', handleConfigUpdated)

    return () => {
      global.state_event.off('navActiveIdUpdated', handleNavIdUpdate)
      global.state_event.off('languageChanged', handleHide)
      global.state_event.off('configUpdated', handleConfigUpdated)
    }
  }, [])

  return visible ? component : null
}

const SearchPage = () => {
  // 平板上的搜索是外壳里的居中模态（原型 .search-modal），不占内容区标签页
  const isPad = useIsPad()
  const [visible, setVisible] = useState(commonState.navActiveId == 'nav_search')
  const component = useMemo(() => <Search />, [])
  useEffect(() => {
    let currentId: CommonState['navActiveId'] = commonState.navActiveId
    const handleNavIdUpdate = (id: CommonState['navActiveId']) => {
      currentId = id
      if (id == 'nav_search') {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      }
    }
    const handleHide = () => {
      if (currentId != 'nav_setting') return
      setVisible(false)
    }
    const handleConfigUpdated = (keys: Array<keyof LX.AppSetting>) => {
      if (keys.some(k => hideKeys.includes(k))) handleHide()
    }
    global.state_event.on('navActiveIdUpdated', handleNavIdUpdate)
    global.state_event.on('languageChanged', handleHide)
    global.state_event.on('configUpdated', handleConfigUpdated)

    return () => {
      global.state_event.off('navActiveIdUpdated', handleNavIdUpdate)
      global.state_event.off('languageChanged', handleHide)
      global.state_event.off('configUpdated', handleConfigUpdated)
    }
  }, [])

  return visible && !isPad ? component : null
}
const SongListPage = () => {
  const [visible, setVisible] = useState(commonState.navActiveId == 'nav_songlist')
  const component = useMemo(() => <SongList />, [])
  useEffect(() => {
    let currentId: CommonState['navActiveId'] = commonState.navActiveId
    const handleNavIdUpdate = (id: CommonState['navActiveId']) => {
      currentId = id
      if (id == 'nav_songlist') {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      }
    }
    const handleHide = () => {
      if (currentId != 'nav_setting') return
      setVisible(false)
    }
    const handleConfigUpdated = (keys: Array<keyof LX.AppSetting>) => {
      if (keys.some(k => hideKeys.includes(k))) handleHide()
    }
    global.state_event.on('navActiveIdUpdated', handleNavIdUpdate)
    global.state_event.on('languageChanged', handleHide)
    global.state_event.on('configUpdated', handleConfigUpdated)

    return () => {
      global.state_event.off('navActiveIdUpdated', handleNavIdUpdate)
      global.state_event.off('languageChanged', handleHide)
      global.state_event.off('configUpdated', handleConfigUpdated)
    }
  }, [])

  return visible ? component : null
  // return activeId == 1 || activeId == 0  ? SongList : null
}
const LeaderboardPage = () => {
  const [visible, setVisible] = useState(commonState.navActiveId == 'nav_top')
  const component = useMemo(() => <Leaderboard />, [])
  useEffect(() => {
    let currentId: CommonState['navActiveId'] = commonState.navActiveId
    const handleNavIdUpdate = (id: CommonState['navActiveId']) => {
      currentId = id
      if (id == 'nav_top') {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      }
    }
    const handleHide = () => {
      if (currentId != 'nav_setting') return
      setVisible(false)
    }
    const handleConfigUpdated = (keys: Array<keyof LX.AppSetting>) => {
      if (keys.some(k => hideKeys.includes(k))) handleHide()
    }
    global.state_event.on('navActiveIdUpdated', handleNavIdUpdate)
    global.state_event.on('languageChanged', handleHide)
    global.state_event.on('configUpdated', handleConfigUpdated)

    return () => {
      global.state_event.off('navActiveIdUpdated', handleNavIdUpdate)
      global.state_event.off('languageChanged', handleHide)
      global.state_event.off('configUpdated', handleConfigUpdated)
    }
  }, [])

  return visible ? component : null
}
const MylistPage = () => {
  const [visible, setVisible] = useState(commonState.navActiveId == 'nav_love')
  const component = useMemo(() => <Mylist />, [])
  useEffect(() => {
    let currentId: CommonState['navActiveId'] = commonState.navActiveId
    const handleNavIdUpdate = (id: CommonState['navActiveId']) => {
      currentId = id
      if (id == 'nav_love') {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      }
    }
    const handleHide = () => {
      if (currentId != 'nav_setting') return
      setVisible(false)
    }
    const handleConfigUpdated = (keys: Array<keyof LX.AppSetting>) => {
      if (keys.some(k => hideKeys.includes(k))) handleHide()
    }
    global.state_event.on('navActiveIdUpdated', handleNavIdUpdate)
    global.state_event.on('languageChanged', handleHide)
    global.state_event.on('configUpdated', handleConfigUpdated)

    return () => {
      global.state_event.off('navActiveIdUpdated', handleNavIdUpdate)
      global.state_event.off('languageChanged', handleHide)
      global.state_event.off('configUpdated', handleConfigUpdated)
    }
  }, [])

  return visible ? component : null
}
const SettingPage = () => {
  const [visible, setVisible] = useState(commonState.navActiveId == 'nav_setting')
  const component = useMemo(() => <Setting />, [])
  useEffect(() => {
    const handleNavIdUpdate = (id: CommonState['navActiveId']) => {
      if (id == 'nav_setting') {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      }
    }
    global.state_event.on('navActiveIdUpdated', handleNavIdUpdate)

    return () => {
      global.state_event.off('navActiveIdUpdated', handleNavIdUpdate)
    }
  }, [])
  return visible ? component : null
}

const PAGE_IDS = [
  'nav_recommend',
  'nav_songlist',
  'nav_top',
  'nav_love',
  'nav_setting',
  'nav_search',
] as const

/** 原型 .tabpage：透明度 + 0.985→1 的轻微放大，280ms cubic-bezier(.32,.72,0,1) */
const TAB_TRANSITION_MS = 280
const tabEase = Easing.bezier(0.32, 0.72, 0, 1)

const createPageAnims = () => {
  const anims: Record<string, Animated.Value> = {}
  for (const id of PAGE_IDS) {
    anims[id] = new Animated.Value(commonState.navActiveId == id ? 1 : 0)
  }
  return anims
}

/**
 * 单个标签页层。children 是稳定的元素引用，切换标签时只有参与淡入/淡出的两层
 * 会重新渲染，其余页面直接命中 memo，减少整棵页面树的协调开销。
 */
const PageLayer = memo(({ anim, isActive, children }: {
  anim: Animated.Value
  isActive: boolean
  children: React.ReactNode
}) => (
  <Animated.View
    collapsable={false}
    pointerEvents={isActive ? 'auto' : 'none'}
    style={{
      ...StyleSheet.absoluteFillObject,
      zIndex: isActive ? 2 : 1,
      opacity: anim,
      // Android 上整页缩放会放大所有子视图的绘制成本，只保留淡入淡出
      transform: Platform.OS == 'ios'
        ? [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }]
        : undefined,
    }}
  >
    {children}
  </Animated.View>
))

PageLayer.displayName = 'PageLayer'

const Main = () => {
  const activeId = useNavActiveId()
  const pageAnims = useRef(createPageAnims()).current
  const prevActiveIdRef = useRef(commonState.navActiveId)

  // 标签页始终挂载（与原型一致）：旧页淡出、新页淡入并轻微放大，滚动位置得以保留
  useEffect(() => {
    const prevId = prevActiveIdRef.current
    prevActiveIdRef.current = activeId
    if (prevId == activeId) return

    // 快速连续切换时，上一轮被中断的页面可能停在半透明的原生动画状态；
    // 把不参与本次过渡的页面显式停掉并归零，避免留下残影。
    for (const id of PAGE_IDS) {
      if (id == activeId || id == prevId) continue
      pageAnims[id].stopAnimation()
      pageAnims[id].setValue(0)
    }

    // 设置页是盖在「我的」上的全屏页：进入时不让「我的」淡出，
    // 这样右滑设置页时能直接露出完整的「我的」，和推入页返回一致
    const keepLove = activeId == 'nav_setting' && prevId == 'nav_love'
    // 搜索是盖在推荐页上的浮层：进出搜索时推荐页保持完整、不参与淡入淡出，
    // 搜索浮层自己下滑关闭，避免关闭时整个推荐页重新淡入/缩放造成闪动
    const keepRecommend = (activeId == 'nav_search' || prevId == 'nav_search') &&
      (activeId == 'nav_recommend' || prevId == 'nav_recommend')
    if (keepRecommend) pageAnims.nav_recommend.setValue(1)
    // 被保留的那一页不参与淡出；搜索页自己的退场仍要淡出，否则会残留在屏幕下方
    const keepPrevPage = (keepLove && prevId == 'nav_love') || (keepRecommend && prevId == 'nav_recommend')

    const animations = [
      Animated.timing(pageAnims[activeId], {
        toValue: 1,
        duration: TAB_TRANSITION_MS,
        easing: tabEase,
        useNativeDriver: true,
      }),
    ]
    if (!keepPrevPage) {
      animations.push(Animated.timing(pageAnims[prevId], {
        toValue: 0,
        duration: TAB_TRANSITION_MS,
        easing: tabEase,
        useNativeDriver: true,
      }))
    }

    Animated.parallel(animations).start(({ finished }) => {
      // native driver 的动画被快速切换打断后可能停在中间值，这里把最终状态钉死
      if (!finished) return
      pageAnims[activeId].setValue(1)
      if (!keepPrevPage) pageAnims[prevId].setValue(0)
    })
  }, [activeId, pageAnims])

  // 不再使用 PagerView 的横向滑动，列表点击无需等待分页停止
  useEffect(() => {
    global.lx.homePagerIdle = true
  }, [])

  // 系统返回键：搜索页返回推荐页，其余交给系统
  useBackHandler(useCallback(() => {
    if (commonState.navActiveId == 'nav_search') {
      setNavActiveId('nav_recommend')
      return true
    }
    // 设置是标签页，系统返回先滑出设置页回「我的」，不要直接退出应用
    if (commonState.navActiveId == 'nav_setting') {
      closeSettings()
      return true
    }
    return false
  }, []))

  // 页面元素只创建一次：切换标签时保持引用稳定，PageLayer 的 memo 才能生效
  const pageElements = useMemo(() => ({
    nav_recommend: <RecommendPage />,
    nav_songlist: <SongListPage />,
    nav_top: <LeaderboardPage />,
    nav_love: <MylistPage />,
    nav_setting: <SettingPage />,
    nav_search: <SearchPage />,
  }), [])

  return (
    <View style={styles.container}>
      {PAGE_IDS.map(id => (
        <PageLayer key={id} anim={pageAnims[id]} isActive={id == activeId}>
          {pageElements[id]}
        </PageLayer>
      ))}
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
})

export default Main
