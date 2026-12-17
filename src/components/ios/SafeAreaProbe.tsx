import { useEffect, useRef } from 'react'
import { AppState, Dimensions, Platform, SafeAreaView, View } from 'react-native'

import { setMeasuredSafeAreaTop } from '@/theme/ios/safeArea'
import { getNativeSafeAreaInsets } from '@/utils/nativeModules/utils'

/**
 * iOS 顶部安全区探针（不渲染任何可见内容）。
 *
 * RN 的 SafeAreaView 会按窗口的 safeAreaInsets 给内容加 paddingTop，
 * 把它的子视图放到窗口里量一次 y 坐标，就是真实的顶部安全区高度。
 * 但在 LiveContainer 虚拟窗口 / iPad 多任务窗口里，safeAreaInsets 可能为 0，
 * 因此同时向原生查询状态栏与窗口的重叠高度，取两者较大值。
 */
export default () => {
  const ref = useRef<View>(null)
  const rnTopRef = useRef(0)
  const nativeTopRef = useRef(0)
  const syncRef = useRef<() => void>(() => {})

  useEffect(() => {
    if (Platform.OS != 'ios') return
    let disposed = false
    const apply = () => {
      if (disposed) return
      const top = Math.max(rnTopRef.current, nativeTopRef.current)
      if (top > 0) setMeasuredSafeAreaTop(top)
    }
    const refreshNative = () => {
      void getNativeSafeAreaInsets().then(insets => {
        if (disposed) return
        nativeTopRef.current = insets.top
        apply()
      })
    }
    const measure = () => {
      ref.current?.measureInWindow((_x, y) => {
        if (disposed) return
        rnTopRef.current = y > 0 ? Math.round(y) : 0
        apply()
        refreshNative()
      })
    }
    syncRef.current = measure

    measure()
    refreshNative()
    const dimSub = Dimensions.addEventListener('change', () => {
      requestAnimationFrame(() => {
        measure()
        refreshNative()
      })
    })
    const appSub = AppState.addEventListener('change', (state) => {
      if (state != 'active') return
      requestAnimationFrame(() => {
        measure()
        refreshNative()
      })
    })

    return () => {
      disposed = true
      syncRef.current = () => {}
      dimSub.remove()
      appSub.remove()
    }
  }, [])

  if (Platform.OS != 'ios') return null

  return (
    <SafeAreaView pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      <View
        ref={ref}
        style={{ width: 1, height: 1 }}
        onLayout={() => { syncRef.current() }}
      />
    </SafeAreaView>
  )
}
