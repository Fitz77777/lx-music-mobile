import { memo } from 'react'
import { View } from 'react-native'

import StatusBar from '@/components/common/StatusBar'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'

/** 头部高度（pt）：只剩状态栏，Pic 用它计算封面尺寸 */
export const HEADER_HEIGHT = 0

/**
 * iOS 播放页顶部：只保留状态栏空间，不再有 grabber。
 * 收起播放页靠下拉/右滑/系统返回（原型 .player 的把手已按需求移除）。
 */
export default memo(() => {
  const insets = useSafeAreaInsets()

  return (
    <View
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}
      style={{ paddingTop: insets.top }}
    >
      <StatusBar />
    </View>
  )
})
