import { Platform, SafeAreaView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react'
import { useI18n } from '@/lang'
import { NAV_MENUS } from '@/config/constant'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosPad, iosPadBottomInset } from '@/theme/ios/tokens'
import { iosScreenRadius } from '@/theme/ios/screenRadius'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSToast from '@/components/ios/Toast'
import PadPlayerBar from '@/components/player/PadPlayerBar'
import SizeView from '@/components/SizeView'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import PageStack from '@/navigation/PageStack'
import { getPages, removePage, subscribePages } from '@/navigation/pageStackStore'
import { LIST_DETAIL_SCREEN } from '@/navigation/screenNames'
import Main from '../Vertical/Main'
import Search from '../Views/Search'

import Sidebar, { type PadSidebarItem } from './Sidebar'
import Rail from './Rail'
import type { InitState } from '@/store/common/state'

/**
 * 平板主页外壳（原型 ui-design/ios26/tablet.html）。
 *
 * 布局：
 *  - 横屏 iPad：258pt 玻璃侧边栏（品牌 / 搜索 / 主导航 / 我的歌单 / 设置）
 *  - 竖屏 iPad 与任意方向 Android 平板：88 / 96pt 图标导航栏
 *  - 右侧内容区是一张 32pt 圆角卡片，底部浮着 80pt 高的玻璃播放条
 *
 * 优先按 iPad Air 6（1180×820 横屏 / 820×1180 竖屏）适配。
 */
export default () => {
  const t = useI18n()
  const activeId = useNavActiveId()
  const { colors, hairline } = useIOSTheme()
  const { width, height } = useWindowDimensions()
  const isAndroid = Platform.OS == 'android'
  // Android 的 SafeAreaView 不生效，状态栏高度需要手动留出（iOS 由 SafeAreaView 处理）
  const statusBarHeight = useStatusbarHeight()

  // 搜索页不属于导航页面，打开时仍高亮「推荐」
  const navActiveId = activeId == 'nav_search' ? 'nav_recommend' : activeId

  // 内容区（右侧卡片）在窗口里的矩形：平板推入页只占这块区域，导航与播放条常驻
  const cardRef = useRef<ComponentRef<typeof View>>(null)
  const [contentRect, setContentRect] = useState<{ left: number, top: number, width: number, height: number } | null>(null)
  const measureCard = useCallback(() => {
    cardRef.current?.measureInWindow((left, top, width, height) => {
      if (width <= 0 || height <= 0) return
      setContentRect(prev => (
        prev &&
        Math.abs(prev.left - left) < 0.5 &&
        Math.abs(prev.top - top) < 0.5 &&
        Math.abs(prev.width - width) < 0.5 &&
        Math.abs(prev.height - height) < 0.5
          ? prev
          : { left, top, width, height }
      ))
    })
  }, [])

  const pages = useSyncExternalStore(subscribePages, getPages)

  // 推入页之前必须已经有内容区矩形（否则页面会按整屏渲染）；页面变化时补测一次
  useEffect(() => {
    if (!contentRect) measureCard()
  }, [contentRect, measureCard, pages.length])
  const topPage = pages[pages.length - 1]
  const playPageOpen = topPage?.mode == 'vertical'

  // 搜索浮层在页面栈之上：从搜索结果推入详情时先收起搜索，
  // 否则搜索会继续盖着刚打开的详情页
  const searchTopPageIdRef = useRef(topPage?.id)
  useEffect(() => {
    const topPageId = topPage?.id
    if (activeId == 'nav_search' && topPageId && topPageId != searchTopPageIdRef.current) {
      setNavActiveId('nav_recommend')
    }
    searchTopPageIdRef.current = topPageId
  }, [activeId, topPage?.id])
  // 页面栈顶部是自建歌单详情时，侧边栏对应歌单显示选中样式
  const openedListId = topPage?.name == LIST_DETAIL_SCREEN
    ? (topPage.props?.listId as string | undefined) ?? null
    : null
  // 打开自建歌单详情时，推荐/歌单/排行榜都不再显示选中态
  const navSelectedId = openedListId ? '' : navActiveId
  const showPlayerBar = contentRect != null && activeId != 'nav_search' && !playPageOpen

  const toItem = (id: string): PadSidebarItem => {
    const menu = NAV_MENUS.find(menu => menu.id == id)!
    return { id, label: t(menu.id), icon: menu.icon }
  }

  // 原型主导航只有「推荐 / 歌单 / 排行榜」，「我的」放在侧边栏的歌单列表里。
  // 图标用原型那套自绘 SVG（星 / 网格 / 柱状），设置沿用字体图标。
  const PAD_NAV_ICONS: Record<string, string> = {
    nav_recommend: 'pad-star',
    nav_songlist: 'pad-grid',
    nav_top: 'pad-bars',
  }
  const navItems: PadSidebarItem[] = ['nav_recommend', 'nav_songlist', 'nav_top'].map(id => {
    const item = toItem(id)
    return { ...item, icon: PAD_NAV_ICONS[id] ?? item.icon }
  })
  const bottomItems: PadSidebarItem[] = [toItem('nav_setting')]

  // 原型：横屏 iPad 用完整侧边栏；竖屏 iPad 与 Android 平板用图标栏
  const compact = isAndroid || height >= width
  const railWidth = isAndroid ? iosPad.railWidthAndroid : iosPad.railWidth

  const handleChange = (id: string) => {
    // 平板的推入页只占右侧内容区，切导航时要先把页面栈清掉，
    // 否则页面仍盖在内容区上，看起来像「点导航没反应」
    for (const page of [...pages].reverse()) removePage(page.id)
    setNavActiveId(id as InitState['navActiveId'])
  }
  const handleSearch = () => {
    setNavActiveId('nav_search')
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.solidBackground }}>
      <IOSBackdrop />
      <SizeView />
      <View style={{ flex: 1, paddingTop: isAndroid ? statusBarHeight : 0 }}>
        {/* 顶部安全区固定占位（与手机端外壳一致，避免内容区高度变化） */}
        {Platform.OS == 'ios' ? <SafeAreaView style={{ backgroundColor: 'transparent' }} /> : null}
        <View style={{
          flex: 1,
          flexDirection: 'row',
          gap: iosPad.appGap,
          paddingHorizontal: iosPad.appPadding,
          paddingTop: 8,
          paddingBottom: iosPad.appPadding,
        }}>
          <View style={{ width: compact ? railWidth : iosPad.sidebarWidth }}>
            {compact
              ? (
                  <Rail
                    navItems={navItems}
                    bottomItems={bottomItems}
                    activeId={navSelectedId}
                    activeListId={openedListId}
                    onChange={handleChange}
                    onSearch={handleSearch}
                  />
                )
              : (
                  <Sidebar
                    navItems={navItems}
                    bottomItems={bottomItems}
                    activeId={navSelectedId}
                    activeListId={openedListId}
                    onChange={handleChange}
                    onSearch={handleSearch}
                  />
                )}
          </View>

          {/* 内容区：32pt 圆角卡片，页面在其内部滚动，底部浮播放条 */}
          <View style={{ flex: 1 }}>
            <View
              ref={cardRef}
              onLayout={measureCard}
              style={{
                flex: 1,
                borderRadius: iosScreenRadius,
                overflow: 'hidden',
                backgroundColor: colors.solidCard,
                borderWidth: hairline,
                borderColor: colors.rowSeparator,
              }}
            >
              <BottomOverlayInsetProvider value={iosPadBottomInset}>
                <Main />
              </BottomOverlayInsetProvider>
            </View>
          </View>
        </View>
      </View>
      <PageStack contentRect={contentRect} />

      {/* 常驻播放条：推入页在它上方结束，播放页全屏时自动收起 */}
      {showPlayerBar
        ? (
            <View
              pointerEvents="box-none"
              style={{
                position: 'absolute',
                left: contentRect.left + iosPad.playerBarInset,
                top: contentRect.top + contentRect.height - iosPad.playerBarInset - iosPad.playerBarHeight,
                width: contentRect.width - iosPad.playerBarInset * 2,
              }}
            >
              <PadPlayerBar />
            </View>
          )
        : null}

      {/* 搜索：挂到页面栈之后并抬高层级，歌单详情等推入页不会盖住搜索弹窗 */}
      {activeId == 'nav_search'
        ? (
            <View style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000 }]}>
              <Search />
            </View>
          )
        : null}

      <IOSToast bottomOffset={iosPadBottomInset} />
    </View>
  )
}
