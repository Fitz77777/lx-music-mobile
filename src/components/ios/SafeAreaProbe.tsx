import { useRef } from 'react'
import { Platform, SafeAreaView, View } from 'react-native'

import { setMeasuredSafeAreaTop } from '@/theme/ios/safeArea'

/**
 * iOS 顶部安全区探针（不渲染任何可见内容）。
 *
 * RN 的 SafeAreaView 会按窗口的 safeAreaInsets 给内容加 paddingTop，
 * 把它的子视图放到窗口里量一次 y 坐标，就是真实的顶部安全区高度。
 * 这样不依赖 RNN 在 iOS 13+ 上不可靠的 statusBarHeight。
 */
export default () => {
  const ref = useRef<View>(null)

  if (Platform.OS != 'ios') return null

  return (
    <SafeAreaView pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      <View
        ref={ref}
        style={{ width: 1, height: 1 }}
        onLayout={() => {
          ref.current?.measureInWindow((_x, y) => {
            if (y > 0) setMeasuredSafeAreaTop(y)
          })
        }}
      />
    </SafeAreaView>
  )
}
