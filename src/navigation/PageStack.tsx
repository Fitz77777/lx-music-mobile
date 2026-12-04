import { useSyncExternalStore } from 'react'
import { StyleSheet, View } from 'react-native'

import FloatingChrome, { FLOATING_CHROME_HEIGHT } from '@/components/player/FloatingChrome'
import { setNavActiveId } from '@/core/common'
import { useNavActiveId } from '@/store/common/hook'
import { useIsPad } from '@/utils/hooks'
import { getPages, pageChromeProgress, subscribePages } from './pageStack'
import { PAGE_COMPONENTS } from './pageScreens'

const BASE_Z = 10

/**
 * 首页内的页面栈 + 全局唯一的底部 Chrome。
 *
 * 普通手机：Chrome 常驻，页面只是它背后的内容；推入页时 Chrome 在同一个实例上
 * 收起/展开，所以不会出现重建窗口或两套玻璃叠加。
 * 平板：首页自己有 PadPlayerBar，只有推入页存在时才显示页面 Chrome（保持旧行为）。
 */
export default () => {
  const pages = useSyncExternalStore(subscribePages, getPages)
  const activeId = useNavActiveId()
  const isPad = useIsPad()

  const top = pages[pages.length - 1]
  const topZ = BASE_Z + Math.max(0, pages.length - 1) * 2
  // 顶部页面本身不显示 Chrome（播放页/设置）时，把 Chrome 放在它下面、
  // 但仍高于更下层的页面；这样页面滑出时会自然露出 Chrome，不需要淡入淡出。
  const chromeZ = !top || top.chrome != 'none' ? topZ + 1 : topZ - 1
  const showBottom = activeId != 'nav_setting'
  const showChrome = !isPad || pages.length > 0

  return (
    <View pointerEvents="box-none" style={styles.root}>
      {
        pages.map((page, index) => {
          const Page = PAGE_COMPONENTS[page.name]
          if (!Page) return null
          return (
            <View
              key={page.id}
              pointerEvents="box-none"
              style={[styles.page, { zIndex: BASE_Z + index * 2 }]}
            >
              <Page componentId={page.id} {...page.props} />
            </View>
          )
        })
      }
      {
        showChrome
          ? (
              <View
                pointerEvents={top && top.chrome == 'none' ? 'none' : 'box-none'}
                style={[styles.chrome, { zIndex: chromeZ }]}
              >
                <FloatingChrome
                  progress={pageChromeProgress}
                  activeId={activeId}
                  onChange={id => { setNavActiveId(id as Parameters<typeof setNavActiveId>[0]) }}
                  showMini={showBottom}
                  showTabbar={showBottom}
                  miniIsHome={pages.length == 0}
                  interactiveTabbar={pages.length == 0}
                />
              </View>
            )
          : null
      }
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
  },
  page: {
    ...StyleSheet.absoluteFillObject,
  },
  chrome: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: FLOATING_CHROME_HEIGHT,
  },
})
