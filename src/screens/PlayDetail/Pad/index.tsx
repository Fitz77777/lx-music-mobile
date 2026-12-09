import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { AppState, View } from 'react-native'

import Header from './components/Header'
import Pic from './components/Pic'
import SongMeta from './components/SongMeta'
import PlayInfo from './components/PlayInfo'
import ControlBtn from './components/ControlBtn'
import Actions from './components/Actions'
import PlaySidePanel, { type PlayPanelTab } from '@/components/player/PlaySidePanel'
import Lyric from '../Vertical/Lyric'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'
import { useWindowSize } from '@/utils/hooks'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'

/**
 * 平板播放页（原型 tablet.html .player-view）：
 * 顶部只有收起按钮，下方左右两栏——左侧封面/歌曲信息/进度/控制/操作，
 * 右侧歌词。横屏比例 1.06 : 0.94，竖屏 0.9 : 1.1，歌词不再是玻璃卡片。
 * 队列与评论共用右侧滑入的浮层（.queue-panel）。
 */

const PANEL_TOP_GAP = 26
const PANEL_SIDE_PADDING = 26
const PANEL_BOTTOM = 18
const PORTRAIT_GAP = 18
const PORTRAIT_SIDE_PADDING = 20

export default memo(({ componentId }: { componentId: string }) => {
  const { width: winWidth, height: winHeight } = useWindowSize()
  const insets = useSafeAreaInsets()
  const isLandscape = winWidth >= winHeight
  const [leftBox, setLeftBox] = useState({ width: 0, height: 0 })
  const [panelVisible, setPanelVisible] = useState(false)
  const [panelTab, setPanelTab] = useState<PlayPanelTab>('queue')

  const showQueue = useCallback(() => {
    setPanelTab('queue')
    setPanelVisible(true)
  }, [])
  const showComment = useCallback(() => {
    setPanelTab('comments')
    setPanelVisible(true)
  }, [])
  const hidePanel = useCallback(() => { setPanelVisible(false) }, [])

  // 播放页常亮：切到后台时释放，回到前台恢复
  useEffect(() => {
    screenkeepAwake()
    const listener = AppState.addEventListener('change', (state) => {
      if (state == 'active') screenkeepAwake()
      else screenUnkeepAwake()
    })
    return () => {
      listener.remove()
      screenUnkeepAwake()
    }
  }, [])

  const handleLeftLayout = useCallback((event: { nativeEvent: { layout: { width: number, height: number } } }) => {
    const { width, height } = event.nativeEvent.layout
    setLeftBox(prev => (
      Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
        ? prev
        : { width, height }
    ))
  }, [])

  // 封面按左栏可用空间收缩：原型 min(330, 78%)，同时给下方信息/进度/控制留位
  const coverSize = useMemo(() => {
    if (leftBox.width <= 0 || leftBox.height <= 0) return 300
    return Math.max(150, Math.min(330, leftBox.width * 0.78, leftBox.height - 310))
  }, [leftBox])

  const gap = isLandscape ? PANEL_TOP_GAP : PORTRAIT_GAP
  const sidePadding = isLandscape ? PANEL_SIDE_PADDING : PORTRAIT_SIDE_PADDING

  return (
    <>
      <Header />
      <View style={{
        flex: 1,
        flexDirection: 'row',
        gap,
        paddingHorizontal: sidePadding,
        paddingBottom: Math.max(PANEL_BOTTOM, insets.bottom + 6),
      }}>
        {/* 左栏：封面 + 歌曲信息 + 进度 + 控制 + 操作 */}
        <View
          onLayout={handleLeftLayout}
          style={{
            flex: isLandscape ? 1.06 : 0.9,
            minWidth: 0,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 6,
          }}
        >
          <Pic componentId={componentId} size={coverSize} />
          <SongMeta />
          <PlayInfo />
          <View nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player} style={{ width: '100%' }}>
            <ControlBtn onShowQueue={showQueue} />
            <Actions onShowComment={showComment} />
          </View>
        </View>

        {/* 右栏：歌词 */}
        <View style={{ flex: isLandscape ? 0.94 : 1.1, minWidth: 0, paddingVertical: 6 }}>
          <Lyric componentId={componentId} topPadding={0} />
        </View>
      </View>
      <PlaySidePanel
        visible={panelVisible}
        tab={panelTab}
        onTabChange={setPanelTab}
        onClose={hidePanel}
        componentId={componentId}
      />
    </>
  )
})
