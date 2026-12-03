import { memo } from 'react'
import { View } from 'react-native'

import StatusBar from '@/components/common/StatusBar'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import commonState from '@/store/common/state'
import { useIOSDismissPan } from '@/navigation/iosGestures'

/** 头部高度（pt），Pic 用它计算封面尺寸 */
export const HEADER_HEIGHT = 32

/**
 * iOS 播放页顶部：只有一根 grabber，靠下拉/右滑/系统返回收起（原型 .player .bar）。
 * 不再放标题、关闭按钮和更多菜单，避免与底部歌曲信息重复。
 */
export default memo(() => {
  const panDismiss = useIOSDismissPan(commonState.componentIds.playDetail)
  const insets = useSafeAreaInsets()
  const { colors } = useIOSTheme()

  return (
    <View
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}
      style={{ paddingTop: insets.top }}
      {...panDismiss.panHandlers}
    >
      <StatusBar />
      <View style={{
        height: HEADER_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <View style={{
          width: 44,
          height: 5,
          borderRadius: 3,
          backgroundColor: colors.tertiaryLabel,
          opacity: 0.5,
        }} />
      </View>
    </View>
  )
})
