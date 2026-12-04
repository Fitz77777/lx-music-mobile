import { SafeAreaView, View } from 'react-native'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSToast from './ios/Toast'
import IOSBackdrop from './ios/Backdrop'
import SizeView from './SizeView'

interface Props {
  children: React.ReactNode
  /** 推入页自管安全区时关闭外层 SafeAreaView，避免顶部/底部重复留白 */
  safeArea?: boolean
}

/**
 * iOS 页面容器：分组灰背景，不渲染主题背景图。
 * 整屏（含上下安全区）使用同一个背景色，避免播放页/详情页出现上下色带。
 */
export default ({ children, safeArea = true }: Props) => {
  const { colors, solidBackground, isDark } = useIOSTheme()
  const background = solidBackground ? (isDark ? '#000000' : '#FFFFFF') : colors.canvas

  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <IOSBackdrop />
      <SizeView />
      {
        safeArea
          ? (
              <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
                <View style={{ flex: 1, backgroundColor: background }}>
                  {children}
                </View>
              </SafeAreaView>
            )
          : <View style={{ flex: 1, backgroundColor: background }}>{children}</View>
      }
      <IOSToast />
    </View>
  )
}
